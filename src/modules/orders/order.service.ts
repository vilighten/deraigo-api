import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { OrderRepository } from './repositories/order.repository';
import { PrismaService } from '../../database/prisma/prisma.service';
import { MailService } from '../../core/notifications/mail/mail.service';
import { NotificationsService } from '../../core/notifications/notifications.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';
import { UpdatePaymentStatusDto } from './dto/update-payment-status.dto';
import { QueryOrderDto } from './dto/query-order.dto';

@Injectable()
export class OrderService {
  constructor(
    private readonly orderRepository: OrderRepository,
    private readonly prisma: PrismaService,
    private readonly mailService: MailService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async findAll(query: QueryOrderDto) {
    return this.orderRepository.findAllPaginated(
      {
        search: query.search,
        paymentStatus: query.paymentStatus,
        shippingStatus: query.shippingStatus,
        userId: query.userId,
      },
      { page: query.page, limit: query.limit },
    );
  }

  async findById(id: string) {
    const order = await this.orderRepository.findByIdWithDetails(id);
    if (!order) throw new NotFoundException('Order not found');
    return order;
  }

  async getStats() {
    return this.orderRepository.getStats();
  }

  async create(dto: CreateOrderDto, userId?: string) {
    // Fetch all products in one query, validate stock, compute prices
    const productIds = dto.items.map((i) => i.productId);
    const products = await this.prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    const productMap = new Map(products.map((p) => [p.id, p]));

    const items = dto.items.map((item) => {
      const product = productMap.get(item.productId);
      if (!product) {
        throw new BadRequestException(`Product ${item.productId} not found`);
      }
      if (product.stock < item.quantity) {
        throw new BadRequestException(
          `Insufficient stock for "${product.name}" (available: ${product.stock})`,
        );
      }

      const price = Number(product.price);

      return {
        productId: product.id,
        name: product.name,
        image: product.thumbnail ?? undefined,
        sku: product.sku ?? undefined,
        size: item.size,
        color: item.color,
        quantity: item.quantity,
        price,
        subtotal: price * item.quantity,
      };
    });

    const subtotal = items.reduce((sum, i) => sum + i.subtotal, 0);

    let discount = 0;
    let couponCode: string | undefined;

    if (dto.couponCode) {
      const coupon = await this.prisma.coupon.findUnique({
        where: { code: dto.couponCode },
      });
      if (
        coupon &&
        coupon.isActive &&
        subtotal >= Number(coupon.minOrderAmount)
      ) {
        discount =
          coupon.type === 'PERCENTAGE'
            ? Math.min(
                (subtotal * Number(coupon.value)) / 100,
                coupon.maxDiscount ? Number(coupon.maxDiscount) : Infinity,
              )
            : Number(coupon.value);
        couponCode = coupon.code;

        await this.prisma.coupon.update({
          where: { id: coupon.id },
          data: { usedCount: { increment: 1 } },
        });
      }
    }

    const shipping = dto.shipping ?? 0;
    const tax = 0; // Wired up once tax settings integration is built
    const total = subtotal + shipping + tax - discount;

    const orderNumber = await this.orderRepository.generateOrderNumber();

    const order = await this.orderRepository.createWithItems({
      orderData: {
        orderNumber,
        checkoutType: dto.checkoutType,
        userId,
        customerFirstName: dto.customerFirstName,
        customerLastName: dto.customerLastName,
        customerEmail: dto.customerEmail,
        customerPhone: dto.customerPhone,
        whatsappNumber: dto.whatsappNumber,
        customerAddress: dto.customerAddress,
        customerCity: dto.customerCity,
        customerPostalCode: dto.customerPostalCode,
        customerCountry: dto.customerCountry ?? 'Pakistan',
        customerNotes: dto.customerNotes,
        subtotal,
        tax,
        shipping,
        discount,
        total,
        paymentMethod: dto.paymentMethod,
        couponCode,
        couponDiscount: discount,
      },
      items,
    });

    // ---- Notify admins + insiders (in-app) + customer (email) ----
    // Fire-and-forget: a notification/email failure must never fail the order.
    this.notifyOnNewOrder(order.id, orderNumber, total).catch(() => undefined);

    if (dto.customerEmail) {
      this.mailService
        .sendOrderConfirmation(dto.customerEmail, {
          orderNumber,
          customerName: dto.customerFirstName,
          items: items.map((i) => ({
            name: i.name,
            quantity: i.quantity,
            price: i.price,
          })),
          total,
          shippingAddress: dto.customerAddress,
        })
        .catch(() => undefined);
    }

    return order;
  }

  async updateStatus(id: string, dto: UpdateOrderStatusDto, actorId?: string) {
    await this.findById(id);

    const order = await this.orderRepository.updateStatusWithTimeline(id, {
      shippingStatus: dto.shippingStatus,
      timelineStatus: dto.timelineStatus,
      note: dto.note,
      trackingNumber: dto.trackingNumber,
      courier: dto.courier,
      updatedById: actorId,
    });

    if (order.customerEmail) {
      this.mailService
        .sendOrderStatusUpdate(order.customerEmail, {
          orderNumber: order.orderNumber,
          customerName: order.customerFirstName,
          status: dto.timelineStatus,
          trackingNumber: dto.trackingNumber,
          courier: dto.courier,
        })
        .catch(() => undefined);
    }

    return order;
  }

  async updatePaymentStatus(id: string, dto: UpdatePaymentStatusDto) {
    await this.findById(id);
    return this.orderRepository.updatePaymentStatus(
      id,
      dto.paymentStatus,
      dto.paymentTransactionId,
    );
  }

  /**
   * Notifies every SUPER_ADMIN and ADMIN with an in-app Notification record
   * whenever a new order comes in - this is the "admin must know when an
   * order is placed" requirement.
   */
  private async notifyOnNewOrder(
    orderId: string,
    orderNumber: string,
    total: number,
  ): Promise<void> {
    const admins = await this.prisma.user.findMany({
      where: {
        deletedAt: null,
        status: 'ACTIVE',
        userRoles: {
          some: { role: { name: { in: ['SUPER_ADMIN', 'ADMIN'] } } },
        },
      },
      select: { id: true },
    });

    await Promise.all(
      admins.map((admin) =>
        this.notificationsService.createAndPush({
          receiverId: admin.id,
          title: 'New order received',
          message: `Order ${orderNumber} was placed - total Rs. ${total.toFixed(2)}`,
          type: 'ORDER_UPDATE',
          redirectUrl: `/orders/${orderId}`,
          metadata: { orderId, orderNumber, total },
        }),
      ),
    );
  }
}
