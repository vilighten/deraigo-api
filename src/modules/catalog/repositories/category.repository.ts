import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../database/base.repository';
import {
  Category,
  CategoryStatus,
  Prisma,
} from '../../../generated/prisma/client';

@Injectable()
export class CategoryRepository extends BaseRepository<
  Category,
  Prisma.CategoryDelegate
> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.category);
  }

  async findAllWithFilters(filters: {
    search?: string;
    status?: CategoryStatus;
    topLevelOnly?: boolean;
  }) {
    return this.prisma.category.findMany({
      where: {
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.topLevelOnly ? { parentCategoryId: null } : {}),
        ...(filters.search
          ? { name: { contains: filters.search, mode: 'insensitive' } }
          : {}),
      },
      orderBy: { createdAt: 'desc' },
      include: {
        subCategories: true,
        _count: { select: { products: true } },
      },
    });
  }

  async findByIdWithDetails(id: string) {
    return this.prisma.category.findUnique({
      where: { id },
      include: {
        parentCategory: true,
        subCategories: true,
        _count: { select: { products: true } },
      },
    });
  }

  async findBySlug(slug: string): Promise<Category | null> {
    return this.prisma.category.findUnique({ where: { slug } });
  }

  async countProducts(categoryId: string): Promise<number> {
    return this.prisma.product.count({ where: { categoryId } });
  }
}
