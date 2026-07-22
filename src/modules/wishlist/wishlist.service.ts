import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { WishlistRepository } from './wishlist.repository';
import { PrismaService } from '../../database/prisma/prisma.service';

@Injectable()
export class WishlistService {
  constructor(
    private readonly wishlistRepository: WishlistRepository,
    private readonly prisma: PrismaService,
  ) {}

  async findAll(userId: string) {
    return this.wishlistRepository.findAllForUser(userId);
  }

  async add(userId: string, productId: string) {
    const product = await this.prisma.product.findUnique({
      where: { id: productId },
    });
    if (!product) throw new NotFoundException('Product not found');

    const existing = await this.wishlistRepository.findByUserAndProduct(
      userId,
      productId,
    );
    if (existing) throw new ConflictException('Product already in wishlist');

    return this.wishlistRepository.create({ userId, productId });
  }

  async remove(userId: string, productId: string) {
    await this.wishlistRepository.remove(userId, productId);
    return { message: 'Removed from wishlist' };
  }
}
