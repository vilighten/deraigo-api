import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma/prisma.service';

@Injectable()
export class ReturnsRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(status?: string) {
    return this.prisma.returnRequest.findMany({
      where: status ? { status: status as never } : {},
      orderBy: { createdAt: 'desc' },
      include: {
        order: {
          select: {
            orderNumber: true,
            customerFirstName: true,
            customerLastName: true,
          },
        },
        items: { include: { orderItem: true } },
      },
    });
  }

  findById(id: string) {
    return this.prisma.returnRequest.findUnique({
      where: { id },
      include: {
        order: true,
        items: { include: { orderItem: true } },
        refund: true,
      },
    });
  }

  findByOrder(orderId: string) {
    return this.prisma.returnRequest.findMany({
      where: { orderId },
      orderBy: { createdAt: 'desc' },
      include: { items: { include: { orderItem: true } } },
    });
  }

  /** Sum of quantity already requested for return across ALL non-rejected
   * ReturnRequests for a given OrderItem — used to prevent returning more
   * units than were ordered, across multiple partial-return requests. */
  async getAlreadyRequestedQuantity(orderItemId: string): Promise<number> {
    const result = await this.prisma.returnItem.aggregate({
      where: {
        orderItemId,
        returnRequest: { status: { not: 'REJECTED' } },
      },
      _sum: { quantity: true },
    });
    return result._sum.quantity ?? 0;
  }

  create(data: {
    orderId: string;
    userId: string;
    reason: string;
    items: { orderItemId: string; quantity: number; reason?: string }[];
  }) {
    return this.prisma.returnRequest.create({
      data: {
        orderId: data.orderId,
        userId: data.userId,
        reason: data.reason,
        items: { createMany: { data: data.items } },
      },
      include: { items: true },
    });
  }

  updateStatus(
    id: string,
    data: {
      status: string;
      reviewedById?: string;
      reviewedAt?: Date;
      rejectedReason?: string;
    },
  ) {
    return this.prisma.returnRequest.update({
      where: { id },
      data: data as never,
    });
  }
}
