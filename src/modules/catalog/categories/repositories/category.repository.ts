import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../../database/repository/base.repository';
import {
  Category,
  CategoryStatus,
  Prisma,
} from '../../../../generated/prisma/client';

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
    featured?: boolean;
    parentCategoryId?: string;
    topLevelOnly?: boolean;
  }) {
    return this.prisma.category.findMany({
      where: {
        ...(filters.status ? { status: filters.status } : {}),
        ...(filters.featured !== undefined
          ? { featured: filters.featured }
          : {}),
        ...(filters.topLevelOnly ? { parentCategoryId: null } : {}),
        ...(filters.parentCategoryId
          ? { parentCategoryId: filters.parentCategoryId }
          : {}),
        ...(filters.search
          ? { name: { contains: filters.search, mode: 'insensitive' } }
          : {}),
      },
      orderBy: { name: 'asc' },
      include: {
        subCategories: true,
        _count: { select: { products: true } },
      },
    });
  }

  /** Full nested tree — top-level categories with their children. Used by nav + parent pickers. */
  async findAllTree() {
    return this.prisma.category.findMany({
      where: { parentCategoryId: null },
      include: {
        subCategories: {
          include: { _count: { select: { products: true } } },
        },
        _count: { select: { products: true } },
      },
      orderBy: { name: 'asc' },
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

  /** Used by CategoryService.remove() to block deletion while children exist. */
  async countSubCategories(categoryId: string): Promise<number> {
    return this.prisma.category.count({
      where: { parentCategoryId: categoryId },
    });
  }
}
