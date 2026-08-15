import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../../database/prisma/prisma.service';
import { BagRepository } from './bag.repository';
import { AddBagItemDto } from './dto/add-bag-item.dto';
import { UpdateBagItemDto } from './dto/update-bag-item.dto';

@Injectable()
export class BagService {
  constructor(
    private readonly bagRepository: BagRepository,
    private readonly prisma: PrismaService,
  ) {}

  async getMyBag(userId: string) {
    return this.bagRepository.findOrCreateForUser(userId);
  }

  async addItem(userId: string, dto: AddBagItemDto) {
    const product = await this.prisma.product.findUnique({
      where: { id: dto.productId },
    });
    if (!product || product.status !== 'ACTIVE') {
      throw new NotFoundException('Product not found or unavailable');
    }
    if (product.stock < dto.quantity) {
      throw new BadRequestException(`Only ${product.stock} unit(s) available`);
    }

    const bag = await this.bagRepository.findOrCreateForUser(userId);

    const existing = await this.prisma.bagItem.findFirst({
      where: {
        bagId: bag.id,
        productId: dto.productId,
        sizeName: dto.size ?? null,
        colorName: dto.color ?? null,
      },
    });

    const price = Number(product.price);

    if (existing) {
      await this.prisma.bagItem.update({
        where: { id: existing.id },
        data: {
          quantity: existing.quantity + dto.quantity,
          subtotal: price * (existing.quantity + dto.quantity),
        },
      });
    } else {
      await this.prisma.bagItem.create({
        data: {
          bagId: bag.id,
          productId: product.id,
          name: product.name,
          image: product.thumbnail,
          sku: product.sku,
          sizeName: dto.size,
          colorName: dto.color,
          quantity: dto.quantity,
          price: product.price,
          subtotal: price * dto.quantity,
        },
      });
    }

    await this.bagRepository.recalculate(bag.id);
    return this.getMyBag(userId);
  }

  async updateItem(userId: string, itemId: string, dto: UpdateBagItemDto) {
    const item = await this.prisma.bagItem.findUnique({
      where: { id: itemId },
      include: { bag: true },
    });
    if (!item) throw new NotFoundException('Bag item not found');
    if (item.bag.userId !== userId)
      throw new ForbiddenException('Not your bag item');

    await this.prisma.bagItem.update({
      where: { id: itemId },
      data: {
        quantity: dto.quantity,
        subtotal: Number(item.price) * dto.quantity,
      },
    });

    await this.bagRepository.recalculate(item.bagId);
    return this.getMyBag(userId);
  }

  async removeItem(userId: string, itemId: string) {
    const item = await this.prisma.bagItem.findUnique({
      where: { id: itemId },
      include: { bag: true },
    });
    if (!item) throw new NotFoundException('Bag item not found');
    if (item.bag.userId !== userId)
      throw new ForbiddenException('Not your bag item');

    await this.prisma.bagItem.delete({ where: { id: itemId } });
    await this.bagRepository.recalculate(item.bagId);
    return this.getMyBag(userId);
  }

  async clear(userId: string) {
    const bag = await this.bagRepository.findOrCreateForUser(userId);
    await this.prisma.bagItem.deleteMany({ where: { bagId: bag.id } });
    await this.bagRepository.recalculate(bag.id);
    return { message: 'Bag cleared' };
  }
}
