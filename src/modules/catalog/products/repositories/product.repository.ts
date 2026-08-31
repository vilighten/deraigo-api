import { ConflictException, Injectable } from '@nestjs/common';
import { PrismaService } from '../../../../database/prisma/prisma.service';
import { BaseRepository } from '../../../../database/repository/base.repository';
import {
  Prisma,
  Product,
  ProductStatus,
} from '../../../../generated/prisma/client';
import { PaginationParams } from '../../../../common/interfaces/pagination.interface';
import { CreateProductVariantDto } from '../dto/product-variant.dto';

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
      brandId?: string;
      status?: ProductStatus;
      featured?: boolean;
      collectionId?: string;
      tagId?: string;
    },
    pagination: PaginationParams,
  ) {
    const where: Prisma.ProductWhereInput = {
      deletedAt: null,
      ...(filters.categoryId ? { categoryId: filters.categoryId } : {}),
      ...(filters.brandId ? { brandId: filters.brandId } : {}),
      ...(filters.status ? { status: filters.status } : {}),
      ...(filters.featured !== undefined ? { featured: filters.featured } : {}),
      ...(filters.collectionId
        ? { collections: { some: { id: filters.collectionId } } }
        : {}),
      ...(filters.tagId
        ? { tagRelations: { some: { id: filters.tagId } } }
        : {}),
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
      include: {
        category: { select: { id: true, name: true, slug: true } },
        brand: { select: { id: true, name: true, logo: true } },
        variants: { where: { deletedAt: null } },
        productImages: { orderBy: { sortOrder: 'asc' }, take: 1 },
      },
    });
  }

  async findByIdWithDetails(id: string) {
    return this.prisma.product.findFirst({
      where: { id, deletedAt: null },
      include: {
        category: true,
        brand: true,
        variants: {
          where: { deletedAt: null },
          include: { size: true, color: true },
        },
        productImages: { orderBy: { sortOrder: 'asc' } },
        collections: true,
        tagRelations: true,
      },
    });
  }

  async findBySlug(slug: string): Promise<Product | null> {
    return this.prisma.product.findUnique({ where: { slug } });
  }

  async findBySku(sku: string): Promise<Product | null> {
    return this.prisma.product.findFirst({ where: { sku } });
  }

  /** Resolves size/color names for the immutable variant snapshot fields. */
  private async resolveVariantSnapshot(
    tx: Prisma.TransactionClient,
    v: CreateProductVariantDto,
  ) {
    const [size, color] = await Promise.all([
      v.sizeId ? tx.size.findUnique({ where: { id: v.sizeId } }) : null,
      v.colorId ? tx.color.findUnique({ where: { id: v.colorId } }) : null,
    ]);
    return { sizeName: size?.name ?? null, colorName: color?.name ?? null };
  }

  async createWithVariants(
    data: Prisma.ProductUncheckedCreateInput,
    variants?: CreateProductVariantDto[],
  ): Promise<Product> {
    return this.prisma.executeInTransaction(async (tx) => {
      const product = await tx.product.create({ data });

      if (variants?.length) {
        for (const v of variants) {
          const snapshot = await this.resolveVariantSnapshot(tx, v);
          await tx.productVariant.create({
            data: {
              productId: product.id,
              sku: v.sku,
              barcode: v.barcode,
              sizeId: v.sizeId,
              colorId: v.colorId,
              ...snapshot,
              attributes: v.attributes as Prisma.InputJsonValue,
              price: v.price,
              comparePrice: v.comparePrice,
              costPrice: v.costPrice,
              stock: v.stock ?? 0,
              lowStockAt: v.lowStockAt ?? 5,
              trackInventory: v.trackInventory ?? true,
            },
          });
        }
      }

      return product;
    });
  }

  /**
   * Upsert-safe variant sync — NEVER hard-deletes a variant, because
   * OrderItem / BagItem / WarehouseStock / StockMovement / PurchaseOrderItem
   * all reference ProductVariant.id. A variant sent with an `id` is updated
   * in place; a variant with no `id` is created; any existing, non-deleted
   * variant NOT present in the incoming list is soft-deleted (deletedAt set)
   * so order/stock history stays intact.
   */
  async updateWithVariants(
    id: string,
    data: Prisma.ProductUncheckedUpdateInput,
    variants?: CreateProductVariantDto[],
  ): Promise<Product> {
    return this.prisma.executeInTransaction(async (tx) => {
      const product = await tx.product.update({ where: { id }, data });

      if (variants) {
        const existing = await tx.productVariant.findMany({
          where: { productId: id, deletedAt: null },
          select: { id: true },
        });
        const existingIds = new Set(existing.map((e) => e.id));
        const incomingIds = new Set(
          variants.filter((v) => v.id).map((v) => v.id as string),
        );

        const toRemove = [...existingIds].filter(
          (eid) => !incomingIds.has(eid),
        );
        if (toRemove.length) {
          await tx.productVariant.updateMany({
            where: { id: { in: toRemove } },
            data: { deletedAt: new Date() },
          });
        }

        for (const v of variants) {
          const snapshot = await this.resolveVariantSnapshot(tx, v);
          const sharedPayload = {
            sku: v.sku,
            barcode: v.barcode,
            sizeId: v.sizeId,
            colorId: v.colorId,
            ...snapshot,
            attributes: v.attributes as Prisma.InputJsonValue,
            price: v.price,
            comparePrice: v.comparePrice,
            costPrice: v.costPrice,
            stock: v.stock,
            lowStockAt: v.lowStockAt,
            trackInventory: v.trackInventory,
          };

          if (v.id && existingIds.has(v.id)) {
            await tx.productVariant.update({
              where: { id: v.id },
              data: sharedPayload,
            });
          } else {
            await tx.productVariant.create({
              data: {
                productId: id,
                ...sharedPayload,
                stock: v.stock ?? 0,
                lowStockAt: v.lowStockAt ?? 5,
                trackInventory: v.trackInventory ?? true,
              },
            });
          }
        }
      }

      return product;
    });
  }

  /**
   * Optimistic-locking stock adjustment for simple (no-variant) products.
   * Checks `version` on write so two concurrent checkouts can never both
   * succeed against a stale read.
   */
  async adjustStock(id: string, delta: number): Promise<Product> {
    return this.prisma.executeInTransaction(async (tx) => {
      const product = await tx.product.findUniqueOrThrow({ where: { id } });
      const newStock = product.stock + delta;
      if (newStock < 0) {
        throw new ConflictException('Insufficient stock');
      }

      const result = await tx.product.updateMany({
        where: { id, version: product.version },
        data: { stock: newStock, version: { increment: 1 } },
      });

      if (result.count === 0) {
        throw new ConflictException(
          'Stock was modified concurrently — please retry',
        );
      }

      return tx.product.findUniqueOrThrow({ where: { id } });
    });
  }

  /** Same optimistic-locking pattern, scoped to a single variant. */
  async adjustVariantStock(variantId: string, delta: number) {
    return this.prisma.executeInTransaction(async (tx) => {
      const variant = await tx.productVariant.findUniqueOrThrow({
        where: { id: variantId },
      });
      const newStock = variant.stock + delta;
      if (newStock < 0) {
        throw new ConflictException('Insufficient stock');
      }

      const result = await tx.productVariant.updateMany({
        where: { id: variantId, version: variant.version },
        data: { stock: newStock, version: { increment: 1 } },
      });

      if (result.count === 0) {
        throw new ConflictException(
          'Stock was modified concurrently — please retry',
        );
      }

      return tx.productVariant.findUniqueOrThrow({
        where: { id: variantId },
      });
    });
  }

  /**
   * Low-stock across BOTH simple products (Product.stock) AND variant-based
   * products (ProductVariant.stock). The old raw-SQL version only checked
   * Product.stock and silently missed every variant-based product.
   */
  async findLowStock() {
    const [simple, variants] = await Promise.all([
      this.prisma.product.findMany({
        where: { status: 'ACTIVE', deletedAt: null, variants: { none: {} } },
        select: {
          id: true,
          name: true,
          sku: true,
          thumbnail: true,
          stock: true,
          lowStockThreshold: true,
        },
      }),
      this.prisma.productVariant.findMany({
        where: {
          deletedAt: null,
          trackInventory: true,
          product: { status: 'ACTIVE', deletedAt: null },
        },
        select: {
          id: true,
          sku: true,
          stock: true,
          lowStockAt: true,
          sizeName: true,
          colorName: true,
          product: { select: { id: true, name: true, thumbnail: true } },
        },
      }),
    ]);

    // Prisma can't compare two columns inside `where`, so the threshold
    // check happens in application code for both sets.
    return {
      simpleProducts: simple.filter((p) => p.stock <= p.lowStockThreshold),
      variants: variants.filter((v) => v.stock <= v.lowStockAt),
    };
  }
}
