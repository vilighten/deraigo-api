import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../database/base.repository';
import {
  Prisma,
  Product,
  ProductStatus,
} from '../../../generated/prisma/client';
import { PaginationParams } from '../../../common/interfaces/pagination.interface';

@Injectable()
export class ProductRepository extends BaseRepository<
  Product,
  Prisma.ProductDelegate
> {
  constructor(prisma: PrismaService) {
    super(prisma, prisma.product);
  }

  async findAllPaginated(
    filters: {
      search?: string;
      categoryId?: string;
      status?: ProductStatus;
      featured?: boolean;
    },
    pagination: PaginationParams,
  ) {
    const where: Prisma.ProductWhereInput = {
      ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.featured !== undefined ? { featured: filters.featured } : {}),
      ...(filters.search
        ? {
            OR: [
              { name: { contains: filters.search, mode: 'insensitive' } },
              { sku: { contains: filters.search, mode: 'insensitive' } },
              {
                brand: {
                  name: { contains: filters.search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
    };

    return this.paginate(pagination, where, {
      category: { select: { id: true, name: true, slug: true } },
      variants: true,
    });
  }

  async findByIdWithDetails(id: string) {
    return this.prisma.product.findUnique({
      where: { id },
      include: {
        category: true,
        variants: true,
      },
    });
  }

  async findBySlug(slug: string): Promise<Product | null> {
    return this.prisma.product.findUnique({ where: { slug } });
  }

  async findBySku(sku: string): Promise<Product | null> {
    return this.prisma.product.findFirst({ where: { sku } });
  }

  async createWithVariants(
    data: Prisma.ProductUncheckedCreateInput,
    variants?: Array<{ size?: string; color?: string; stock?: number }>,
  ): Promise<Product> {
    return this.prisma.executeInTransaction(async (tx) => {
      const product = await tx.product.create({ data });

      if (variants?.length) {
        await tx.productVariant.createMany({
          data: variants.map((v) => ({
            productId: product.id,
            size: v.size,
            color: v.color,
            stock: v.stock ?? 0,
          })),
        });
      }

      return product;
    });
  }

  async updateWithVariants(
    id: string,
    data: Prisma.ProductUncheckedUpdateInput,
    variants?: Array<{ size?: string; color?: string; stock?: number }>,
  ): Promise<Product> {
    return this.prisma.executeInTransaction(async (tx) => {
      const product = await tx.product.update({ where: { id }, data });

      if (variants) {
        // Full replace - simplest, most predictable strategy for a small
        // per-product variant list (sizes/colors rarely exceed a handful).
        await tx.productVariant.deleteMany({ where: { productId: id } });
        if (variants.length) {
          await tx.productVariant.createMany({
            data: variants.map((v) => ({
              productId: id,
              size: v.size,
              color: v.color,
              stock: v.stock ?? 0,
            })),
          });
        }
      }

      return product;
    });
  }

  async adjustStock(id: string, delta: number): Promise<Product> {
    return this.prisma.product.update({
      where: { id },
      data: { stock: { increment: delta } },
    });
  }

  async findLowStock(): Promise<Product[]> {
    return this.prisma.$queryRaw<Product[]>`
      SELECT * FROM products WHERE stock <= "lowStockThreshold" AND status = 'ACTIVE'
    `;
  }
}
