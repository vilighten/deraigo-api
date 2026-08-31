import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma/prisma.service';

@Injectable()
export class CollectionRepository {
  constructor(private readonly prisma: PrismaService) {}

  findAll(filters: { search?: string; isActive?: boolean }) {
    return this.prisma.collection.findMany({
      where: {
        ...(filters.isActive !== undefined
          ? { isActive: filters.isActive }
          : {}),
        ...(filters.search
          ? { name: { contains: filters.search, mode: 'insensitive' } }
          : {}),
      },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { products: true } } },
    });
  }

  findById(id: string) {
    return this.prisma.collection.findUnique({
      where: { id },
      include: {
        products: {
          select: {
            id: true,
            name: true,
            slug: true,
            thumbnail: true,
            price: true,
          },
        },
      },
    });
  }

  findBySlug(slug: string) {
    return this.prisma.collection.findUnique({ where: { slug } });
  }

  create(data: {
    name: string;
    slug: string;
    description?: string;
    image?: string;
    isActive?: boolean;
    sortOrder?: number;
    productIds?: string[];
  }) {
    const { productIds, ...rest } = data;
    return this.prisma.collection.create({
      data: {
        ...rest,
        ...(productIds?.length
          ? { products: { connect: productIds.map((id) => ({ id })) } }
          : {}),
      },
    });
  }

  update(
    id: string,
    data: {
      name?: string;
      slug?: string;
      description?: string;
      image?: string;
      isActive?: boolean;
      sortOrder?: number;
      productIds?: string[];
    },
  ) {
    const { productIds, ...rest } = data;
    return this.prisma.collection.update({
      where: { id },
      data: {
        ...rest,
        // `set` replaces the whole membership list — matches how the admin
        // UI is expected to send the full current product list on edit.
        ...(productIds !== undefined
          ? { products: { set: productIds.map((id) => ({ id })) } }
          : {}),
      },
    });
  }

  delete(id: string) {
    return this.prisma.collection.delete({ where: { id } });
  }
}
