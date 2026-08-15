import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, StockMovementType } from '../../generated/prisma/client';
import { PrismaService } from '../../database/prisma/prisma.service';
import { QueryInventoryDto } from './dto/query-inventory.dto';
import { AdjustStockDto } from './dto/adjust-stock.dto';
import { SetStockDto } from './dto/set-stock.dto';

@Injectable()
export class InventoryService {
  constructor(private readonly prisma: PrismaService) {}

  async list(query: QueryInventoryDto) {
    const page = query.page ?? 1;
    const limit = query.limit ?? 20;
    const skip = (page - 1) * limit;

    const where: Prisma.ProductVariantWhereInput = {
      trackInventory: true,
      deletedAt: null,
      product: { deletedAt: null },
      ...(query.search
        ? {
            OR: [
              { sku: { contains: query.search, mode: 'insensitive' } },
              {
                product: {
                  name: { contains: query.search, mode: 'insensitive' },
                },
              },
            ],
          }
        : {}),
      ...(query.outOfStockOnly ? { stock: { lte: 0 } } : {}),
      ...(query.lowStockOnly
        ? {
            // stock <= lowStockAt AND stock > 0 optional — include 0 if you want
            AND: [
              { stock: { gt: 0 } },
              // Prisma can't compare two columns easily without raw; filter in app or use raw
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      this.prisma.productVariant.findMany({
        where,
        skip,
        take: limit,
        orderBy: [{ stock: 'asc' }, { sku: 'asc' }],
        select: {
          id: true,
          sku: true,
          stock: true,
          lowStockAt: true,
          trackInventory: true,
          product: {
            select: {
              id: true,
              name: true,
              slug: true,
              status: true,
            },
          },
        },
      }),
      this.prisma.productVariant.count({ where }),
    ]);

    let data = rows.map((v) => ({
      ...v,
      isLowStock: v.stock > 0 && v.stock <= v.lowStockAt,
      isOutOfStock: v.stock <= 0,
    }));

    if (query.lowStockOnly) {
      data = data.filter((v) => v.isLowStock || v.isOutOfStock);
    }

    return {
      data,
      meta: {
        page,
        limit,
        total: query.lowStockOnly ? data.length : total,
        totalPages:
          Math.ceil((query.lowStockOnly ? data.length : total) / limit) || 1,
      },
    };
  }

  async stats() {
    const variants = await this.prisma.productVariant.findMany({
      where: { trackInventory: true, deletedAt: null },
      select: { stock: true, lowStockAt: true },
    });

    let inStock = 0;
    let lowStock = 0;
    let outOfStock = 0;
    let units = 0;

    for (const v of variants) {
      units += v.stock;
      if (v.stock <= 0) outOfStock++;
      else if (v.stock <= v.lowStockAt) lowStock++;
      else inStock++;
    }

    return {
      variants: variants.length,
      units,
      inStock,
      lowStock,
      outOfStock,
    };
  }

  async getMovements(variantId: string, take = 50) {
    await this.assertVariant(variantId);
    return this.prisma.stockMovement.findMany({
      where: { variantId },
      orderBy: { createdAt: 'desc' },
      take,
    });
  }

  async adjust(dto: AdjustStockDto, actorId?: string) {
    if (dto.quantity === 0) {
      throw new BadRequestException('quantity cannot be 0');
    }

    return this.prisma.executeInTransaction(async (tx) => {
      const variant = await tx.productVariant.findFirst({
        where: { id: dto.variantId, deletedAt: null },
      });
      if (!variant) throw new NotFoundException('Variant not found');
      if (!variant.trackInventory) {
        throw new BadRequestException(
          'Inventory tracking disabled for this variant',
        );
      }

      const next = variant.stock + dto.quantity;
      if (next < 0) {
        throw new BadRequestException(
          `Insufficient stock. Current: ${variant.stock}, requested delta: ${dto.quantity}`,
        );
      }

      const updated = await tx.productVariant.update({
        where: { id: variant.id },
        data: { stock: next },
      });

      await tx.stockMovement.create({
        data: {
          variantId: variant.id,
          type: dto.type ?? StockMovementType.ADJUSTMENT,
          quantity: dto.quantity,
          balanceAfter: next,
          reason: dto.reason,
          actorId,
        },
      });

      return updated;
    });
  }

  async setStock(dto: SetStockDto, actorId?: string) {
    return this.prisma.executeInTransaction(async (tx) => {
      const variant = await tx.productVariant.findFirst({
        where: { id: dto.variantId, deletedAt: null },
      });
      if (!variant) throw new NotFoundException('Variant not found');

      const delta = dto.stock - variant.stock;

      const updated = await tx.productVariant.update({
        where: { id: variant.id },
        data: { stock: dto.stock },
      });

      if (delta !== 0) {
        await tx.stockMovement.create({
          data: {
            variantId: variant.id,
            type: StockMovementType.ADJUSTMENT,
            quantity: delta,
            balanceAfter: dto.stock,
            reason: dto.reason ?? 'Manual set stock',
            actorId,
          },
        });
      }

      return updated;
    });
  }

  async updateThreshold(variantId: string, lowStockAt: number) {
    await this.assertVariant(variantId);
    return this.prisma.productVariant.update({
      where: { id: variantId },
      data: { lowStockAt },
    });
  }

  private async assertVariant(id: string) {
    const v = await this.prisma.productVariant.findFirst({
      where: { id, deletedAt: null },
      select: { id: true },
    });
    if (!v) throw new NotFoundException('Variant not found');
  }
}
