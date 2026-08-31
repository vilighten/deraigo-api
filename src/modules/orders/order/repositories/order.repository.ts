import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../../database/repository/base.repository';
import {
  Order,
  OrderTimelineStatus,
  PaymentStatus,
  Prisma,
  ShippingStatus,
} from '../../../../generated/prisma/client';
import { PaginationParams } from '../../../../common/interfaces/pagination.interface';

export interface ResolvedOrderItem {
  productId: string;
  variantId?: string;
  name: string;
  image?: string;
  sku?: string;
  size?: string;
  color?: string;
  quantity: number;
  price: number;
  subtotal: number;
}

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
      channelKey?: string;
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
      ...(filters.channelKey ? { channelKey: filters.channelKey } : {}),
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
            variant: { select: { id: true, sku: true } },
            returnItems: true,
          },
        },
        timeline: { orderBy: { createdAt: 'desc' } },
        user: { select: { id: true, email: true, username: true } },
        returnRequests: {
          include: { items: true },
          orderBy: { createdAt: 'desc' },
        },
        orderRefunds: { orderBy: { createdAt: 'desc' } },
        channel: { select: { id: true, key: true, name: true } },
      },
    });
  }

  async findByOrderNumber(orderNumber: string) {
    return this.prisma.order.findUnique({ where: { orderNumber } });
  }

  /** Idempotent-replay lookup — see CreateOrderDto.idempotencyKey doc. */
  async findByIdempotencyKey(key: string) {
    return this.prisma.order.findUnique({ where: { idempotencyKey: key } });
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

  /**
   * Creates the order + items in one transaction, and decrements stock at
   * the correct level per item: ProductVariant.stock (optimistic-locked via
   * `version`) when a variant was ordered, Product.stock otherwise. Writes
   * a StockMovement row for every decrement so it's auditable the same way
   * a manual adjustment or a return-restock is.
   */
  async createWithItems(params: {
    orderData: Prisma.OrderUncheckedCreateInput;
    items: ResolvedOrderItem[];
  }): Promise<Order> {
    return this.prisma.executeInTransaction(async (tx) => {
      const order = await tx.order.create({ data: params.orderData });

      await tx.orderItem.createMany({
        data: params.items.map((item) => ({
          orderId: order.id,
          productId: item.productId,
          variantId: item.variantId,
          name: item.name,
          image: item.image,
          sku: item.sku,
          size: item.size,
          color: item.color,
          quantity: item.quantity,
          price: item.price,
          subtotal: item.subtotal,
        })),
      });

      await tx.orderTimeline.create({
        data: {
          orderId: order.id,
          status: 'PENDING',
          note: 'Order placed',
        },
      });

      for (const item of params.items) {
        if (item.variantId) {
          const variant = await tx.productVariant.findUniqueOrThrow({
            where: { id: item.variantId },
          });

          if (variant.trackInventory) {
            const newStock = variant.stock - item.quantity;
            if (newStock < 0) {
              throw new ConflictException(
                `Insufficient stock for variant (available: ${variant.stock})`,
              );
            }

            const result = await tx.productVariant.updateMany({
              where: { id: item.variantId, version: variant.version },
              data: { stock: newStock, version: { increment: 1 } },
            });
            if (result.count === 0) {
              throw new ConflictException(
                'Stock was modified concurrently — please retry checkout',
              );
            }

            await tx.stockMovement.create({
              data: {
                variantId: item.variantId,
                type: 'SALE',
                quantity: -item.quantity,
                balanceAfter: newStock,
                referenceId: order.id,
                reason: `Order ${order.orderNumber}`,
              },
            });
          }

          await tx.product.update({
            where: { id: item.productId },
            data: { sold: { increment: item.quantity } },
          });
        } else {
          // Simple (non-variant) product — same optimistic-lock pattern as
          // ProductRepository.adjustStock, inlined here since this write
          // must be part of the same order-creation transaction.
          const product = await tx.product.findUniqueOrThrow({
            where: { id: item.productId },
          });
          const newStock = product.stock - item.quantity;
          if (newStock < 0) {
            throw new ConflictException(
              `Insufficient stock for "${product.name}" (available: ${product.stock})`,
            );
          }

          const result = await tx.product.updateMany({
            where: { id: item.productId, version: product.version },
            data: {
              stock: newStock,
              sold: { increment: item.quantity },
              version: { increment: 1 },
            },
          });
          if (result.count === 0) {
            throw new ConflictException(
              'Stock was modified concurrently — please retry checkout',
            );
          }
        }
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
