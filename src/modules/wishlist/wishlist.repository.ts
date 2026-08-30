import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { BaseRepository } from '../../database/repository/base.repository';
import { Wishlist, Prisma } from '../../generated/prisma/client';

@Injectable()
export class WishlistRepository extends BaseRepository<
  Wishlist,
  Prisma.WishlistDelegate
> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.wishlist);
  }

  async findAllForUser(userId: string) {
    return this.prisma.wishlist.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      include: {
        product: {
          select: {
            id: true,
            name: true,
            slug: true,
            price: true,
            comparePrice: true,
            thumbnail: true,
            status: true,
          },
        },
      },
    });
  }

  async findByUserAndProduct(
    userId: string,
    productId: string,
  ): Promise<Wishlist | null> {
    return this.prisma.wishlist.findUnique({
      where: { userId_productId: { userId, productId } },
    });
  }

  async remove(userId: string, productId: string): Promise<void> {
    await this.prisma.wishlist.deleteMany({ where: { userId, productId } });
  }
}
