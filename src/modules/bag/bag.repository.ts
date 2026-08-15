import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';

@Injectable()
export class BagRepository {
  constructor(private readonly prisma: PrismaService) {}

  async findOrCreateForUser(userId: string) {
    const existing = await this.prisma.bag.findUnique({
      where: { userId },
      include: {
        items: {
          include: {
            product: {
              select: {
                name: true,
                thumbnail: true,
                stock: true,
                status: true,
              },
            },
          },
        },
      },
    });
    if (existing) return existing;

    return this.prisma.bag.create({
      data: { userId },
      include: { items: true },
    });
  }

  async recalculate(bagId: string) {
    const items = await this.prisma.bagItem.findMany({ where: { bagId } });

    const subtotal = items.reduce((sum, i) => sum + Number(i.subtotal), 0);
    const totalItems = items.reduce((sum, i) => sum + i.quantity, 0);

    return this.prisma.bag.update({
      where: { id: bagId },
      data: { subtotal, totalItems },
    });
  }
}
