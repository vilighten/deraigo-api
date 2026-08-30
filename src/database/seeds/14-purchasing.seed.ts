import { Logger } from '@nestjs/common';
import {
  PrismaClient,
  StockTransferStatus,
  PurchaseOrderStatus,
} from '../../generated/prisma/client';

const logger = new Logger('seedPurchasing');

export async function seedPurchasing(prisma: PrismaClient): Promise<void> {
  const [mainWarehouse, secondWarehouse] = await prisma.warehouse.findMany({
    take: 2,
  });
  const supplier = await prisma.supplier.findFirst();
  const variants = await prisma.productVariant.findMany({ take: 5 });

  if (!mainWarehouse || !secondWarehouse || !supplier || !variants.length) {
    logger.warn(
      'Warehouses/supplier/variants not found — run earlier seeders first. Skipping.',
    );
    return;
  }

  // ── StockTransfer: main → second warehouse, one COMPLETED, one PENDING ──
  const existingTransfer = await prisma.stockTransfer.findFirst({
    where: { variantId: variants[0].id },
  });
  if (!existingTransfer) {
    await prisma.stockTransfer.create({
      data: {
        variantId: variants[0].id,
        fromWarehouseId: mainWarehouse.id,
        toWarehouseId: secondWarehouse.id,
        quantity: 10,
        status: StockTransferStatus.COMPLETED,
        note: 'Rebalancing stock ahead of Karachi flash sale',
        completedAt: new Date(),
      },
    });
  }
  if (variants[1]) {
    const existingTransfer2 = await prisma.stockTransfer.findFirst({
      where: { variantId: variants[1].id },
    });
    if (!existingTransfer2) {
      await prisma.stockTransfer.create({
        data: {
          variantId: variants[1].id,
          fromWarehouseId: secondWarehouse.id,
          toWarehouseId: mainWarehouse.id,
          quantity: 6,
          status: StockTransferStatus.PENDING,
          note: 'Awaiting courier pickup',
        },
      });
    }
  }

  // ── PurchaseOrder + items ──
  const poNumber = 'PO-2026-0001';
  const existingPo = await prisma.purchaseOrder.findUnique({
    where: { poNumber },
  });
  if (!existingPo) {
    const items = variants.slice(0, 3).map((v) => ({
      variantId: v.id,
      quantityOrdered: 40,
      quantityReceived: 40,
      unitCost: Number(v.costPrice ?? 800),
    }));
    const subtotal = items.reduce(
      (sum, i) => sum + i.quantityOrdered * i.unitCost,
      0,
    );

    await prisma.purchaseOrder.create({
      data: {
        poNumber,
        supplierId: supplier.id,
        warehouseId: mainWarehouse.id,
        status: PurchaseOrderStatus.RECEIVED,
        subtotal,
        notes: 'Restock ahead of the Weekend Flash Sale',
        orderedAt: new Date(Date.now() - 14 * 24 * 60 * 60 * 1000),
        expectedAt: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000),
        receivedAt: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000),
        items: { create: items },
      },
    });
  }

  const poNumber2 = 'PO-2026-0002';
  const existingPo2 = await prisma.purchaseOrder.findUnique({
    where: { poNumber: poNumber2 },
  });
  if (!existingPo2 && variants[3]) {
    await prisma.purchaseOrder.create({
      data: {
        poNumber: poNumber2,
        supplierId: supplier.id,
        warehouseId: secondWarehouse.id,
        status: PurchaseOrderStatus.ORDERED,
        subtotal: 40 * Number(variants[3].costPrice ?? 800),
        notes: 'New color restock — in transit',
        orderedAt: new Date(),
        expectedAt: new Date(Date.now() + 10 * 24 * 60 * 60 * 1000),
        items: {
          create: [
            {
              variantId: variants[3].id,
              quantityOrdered: 40,
              quantityReceived: 0,
              unitCost: Number(variants[3].costPrice ?? 800),
            },
          ],
        },
      },
    });
  }

  logger.log('Seeded stock transfers and purchase orders with line items.');
}
