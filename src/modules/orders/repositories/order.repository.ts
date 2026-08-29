import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../database/base.repository';
import {
  Order,
  OrderTimelineStatus,
  PaymentStatus,
  Prisma,
  ShippingStatus,
} from '../../../generated/prisma/client';
import { PaginationParams } from '../../../common/interfaces/pagination.interface';

@Injectable()
export class OrderRepository extends BaseRepository<
  Order,
  Prisma.OrderDelegate
> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.order);
  }

  async findAllPaginated(
    filters: {
      search?: string;
      paymentStatus?: PaymentStatus;
      shippingStatus?: ShippingStatus;
      userId?: string;
    },
    pagination: PaginationParams,
  ) {
    const where: Prisma.OrderWhereInput = {
      ...(filters.paymentStatus
        ? { paymentStatus: filters.paymentStatus }
        : {}),
      ...(filters.shippingStatus
        ? { shippingStatus: filters.shippingStatus }
        : {}),
      ...(filters.userId ? { userId: filters.userId } : {}),
      ...(filters.search
        ? {
            OR: [
              {
                orderNumber: { contains: filters.search, mode: 'insensitive' },
              },
              {
                customerFirstName: {
                  contains: filters.search,
                  mode: 'insensitive',
                },
              },
              {
                customerLastName: {
                  contains: filters.search,
                  mode: 'insensitive',
                },
              },
              {
                customerEmail: {
                  contains: filters.search,
                  mode: 'insensitive',
                },
              },
              {
                customerPhone: {
                  contains: filters.search,
                  mode: 'insensitive',
                },
              },
            ],
          }
        : {}),
    };

    return this.paginate(pagination, where, {
      include: { items: true },
    });
  }

  async findByIdWithDetails(id: string) {
    return this.prisma.order.findUnique({
      where: { id },
      include: {
        items: {
          include: {
            product: { select: { id: true, name: true, thumbnail: true } },
          },
        },
        timeline: { orderBy: { createdAt: 'desc' } },
        user: { select: { id: true, email: true, username: true } },
      },
    });
  }

  async findByOrderNumber(orderNumber: string) {
    return this.prisma.order.findUnique({ where: { orderNumber } });
  }

  async generateOrderNumber(): Promise<string> {
    // ORD-YYYYMMDD-XXXX, collision-checked
    const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, '');
    let orderNumber: string;
    let exists = true;

    do {
      const random = Math.floor(1000 + Math.random() * 9000);
      orderNumber = `ORD-${datePart}-${random}`;
      exists = !!(await this.findByOrderNumber(orderNumber));
    } while (exists);

    return orderNumber;
  }

  async createWithItems(params: {
    orderData: Prisma.OrderUncheckedCreateInput;
    items: Array<{
      productId: string;
      name: string;
      image?: string;
      sku?: string;
      size?: string;
      color?: string;
      quantity: number;
      price: number;
      subtotal: number;
    }>;
  }): Promise<Order> {
    return this.prisma.executeInTransaction(async (tx) => {
      const order = await tx.order.create({ data: params.orderData });

      await tx.orderItem.createMany({
        data: params.items.map((item) => ({ ...item, orderId: order.id })),
      });

      await tx.orderTimeline.create({
        data: {
          orderId: order.id,
          status: 'PENDING',
          note: 'Order placed',
        },
      });

      // Decrement stock for each item ordered
      for (const item of params.items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: { decrement: item.quantity },
            sold: { increment: item.quantity },
          },
        });
      }

      return order;
    });
  }

  async updateStatusWithTimeline(
    id: string,
    params: {
      shippingStatus: ShippingStatus;
      timelineStatus: OrderTimelineStatus;
      note?: string;
      trackingNumber?: string;
      courier?: string;
      updatedById?: string;
    },
  ): Promise<Order> {
    return this.prisma.executeInTransaction(async (tx) => {
      const order = await tx.order.update({
        where: { id },
        data: {
          shippingStatus: params.shippingStatus,
          trackingNumber: params.trackingNumber,
          courier: params.courier,
          shippedAt:
            params.shippingStatus === 'SHIPPED' ? new Date() : undefined,
          deliveredAt:
            params.shippingStatus === 'DELIVERED' ? new Date() : undefined,
        },
      });

      await tx.orderTimeline.create({
        data: {
          orderId: id,
          status: params.timelineStatus,
          note: params.note,
          updatedById: params.updatedById,
        },
      });

      return order;
    });
  }

  async updatePaymentStatus(
    id: string,
    paymentStatus: PaymentStatus,
    paymentTransactionId?: string,
  ): Promise<Order> {
    return this.update(id, {
      paymentStatus,
      paymentTransactionId,
      paidAt: paymentStatus === 'PAID' ? new Date() : undefined,
    });
  }

  async getStats() {
    const [totalOrders, pendingOrders, totalRevenue] = await Promise.all([
      this.prisma.order.count(),
      this.prisma.order.count({ where: { shippingStatus: 'PROCESSING' } }),
      this.prisma.order.aggregate({
        where: { paymentStatus: 'PAID' },
        _sum: { total: true },
      }),
    ]);

    return {
      totalOrders,
      pendingOrders,
      totalRevenue: totalRevenue._sum.total ?? 0,
    };
  }
}
