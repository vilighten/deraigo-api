import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma/prisma.service';

@Injectable()
export class ProductImageRepository {
  constructor(private readonly prisma: PrismaService) {}

  findByProduct(productId: string) {
    return this.prisma.productImage.findMany({
      where: { productId },
      orderBy: { sortOrder: 'asc' },
    });
  }

  findById(id: string) {
    return this.prisma.productImage.findUnique({ where: { id } });
  }

  async create(data: {
    productId: string;
    variantId?: string;
    url: string;
    altText?: string;
    sortOrder?: number;
  }) {
    let sortOrder = data.sortOrder;
    if (sortOrder === undefined) {
      const max = await this.prisma.productImage.aggregate({
        where: { productId: data.productId },
        _max: { sortOrder: true },
      });
      sortOrder = (max._max.sortOrder ?? -1) + 1;
    }
    return this.prisma.productImage.create({ data: { ...data, sortOrder } });
  }

  delete(id: string) {
    return this.prisma.productImage.delete({ where: { id } });
  }

  async reorder(items: { id: string; sortOrder: number }[]): Promise<void> {
    await this.prisma.$transaction(
      items.map((i) =>
        this.prisma.productImage.update({
          where: { id: i.id },
          data: { sortOrder: i.sortOrder },
        }),
      ),
    );
  }
}
