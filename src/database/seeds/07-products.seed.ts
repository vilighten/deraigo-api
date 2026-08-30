import { Logger } from '@nestjs/common';
import {
  PrismaClient,
  ProductStatus,
  StockMovementType,
} from '../../generated/prisma/client';
import { unsplash } from './data/constants';
import { PRODUCTS } from './data/products';
import { slugify } from './05-taxonomy.seed';

const logger = new Logger('seedProducts');

export async function seedProducts(prisma: PrismaClient): Promise<void> {
  const brand = await prisma.brand.findFirst({ where: { name: 'Deraigo' } });
  const warehouse = await prisma.warehouse.findFirst({
    where: { isDefault: true },
  });
  if (!brand || !warehouse) {
    logger.warn('Brand/warehouse missing — run 06 + 07 first. Skipping.');
    return;
  }

  for (const def of PRODUCTS) {
    const slug = slugify(def.name);
    if (await prisma.product.findUnique({ where: { slug } })) continue;

    const category = await prisma.category.findUnique({
      where: { slug: def.categorySlug },
    });
    if (!category) {
      logger.warn(`Category ${def.categorySlug} not found — skip ${def.name}`);
      continue;
    }

    const colorRows = await prisma.color.findMany({
      where: { name: { in: def.colors } },
    });
    const sizeRows = await prisma.size.findMany({
      where: { name: { in: def.sizes } },
    });
    const tagRows = await prisma.tag.findMany({
      where: { slug: { in: def.tags.map(slugify) } },
    });

    const imageUrls = def.images.map((id) => unsplash(id, 1200, 1500));
    const product = await prisma.product.create({
      data: {
        name: def.name,
        slug,
        sku: `DRG-${slug.toUpperCase().replace(/-/g, '').slice(0, 12)}`,
        shortDescription: def.shortDescription,
        description: def.description,
        price: def.price,
        comparePrice: def.comparePrice ?? null,
        costPrice: Math.round(def.price * 0.45),
        status: ProductStatus.ACTIVE,
        featured: def.featured ?? false,
        brandId: brand.id,
        categoryId: category.id,
        thumbnail: unsplash(def.images[0], 800, 1000),
        images: imageUrls,
        gender: def.gender,
        tags: def.tags,
        tagRelations: { connect: tagRows.map((t) => ({ id: t.id })) },
        productImages: {
          create: def.images.map((imgId, i) => ({
            url: unsplash(imgId, 1200, 1500),
            altText: `${def.name} — view ${i + 1}`,
            sortOrder: i,
          })),
        },
      },
    });

    let totalStock = 0;
    for (const color of colorRows) {
      for (const size of sizeRows) {
        const qty = 50;
        const variant = await prisma.productVariant.create({
          data: {
            productId: product.id,
            sku: `${product.sku}-${color.name.slice(0, 3).toUpperCase()}-${size.name.replace(/\s+/g, '').slice(0, 6)}`,
            price: def.price,
            costPrice: Math.round(def.price * 0.45),
            colorId: color.id,
            sizeId: size.id,
            colorName: color.name,
            sizeName: size.name,
            stock: qty,
            trackInventory: true,
          },
        });

        await prisma.warehouseStock.create({
          data: {
            warehouseId: warehouse.id,
            variantId: variant.id,
            quantity: qty,
            reserved: 0,
          },
        });

        await prisma.stockMovement.create({
          data: {
            variantId: variant.id,
            warehouseId: warehouse.id,
            type: StockMovementType.RESTOCK,
            quantity: qty,
            balanceAfter: qty,
            reason: 'Initial stock seed',
          },
        });
        totalStock += qty;
      }
    }

    await prisma.product.update({
      where: { id: product.id },
      data: { stock: totalStock },
    });
    logger.log(`Created: ${def.name}`);
  }

  logger.log(`Seeded ${PRODUCTS.length} products.`);
}
