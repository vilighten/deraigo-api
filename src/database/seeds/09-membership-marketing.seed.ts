import { Logger } from '@nestjs/common';
import { PrismaClient } from '../../generated/prisma/client';
import {
  MEMBERSHIP_PLANS,
  POINT_RULES,
  CUSTOMER_GROUPS,
  COUPONS,
  BANNERS,
} from './data/marketing';

const logger = new Logger('seedMembershipMarketing');

export async function seedMembershipAndMarketing(
  prisma: PrismaClient,
): Promise<void> {
  for (const p of MEMBERSHIP_PLANS) {
    await prisma.membershipPlan.upsert({
      where: { name: p.name },
      update: {},
      create: { ...p },
    });
  }

  for (const r of POINT_RULES) {
    const existing = await prisma.pointRule.findFirst({
      where: { name: r.name },
    });
    if (!existing) {
      await prisma.pointRule.create({
        data: {
          name: r.name,
          trigger: r.trigger,
          pointsPerUnit: (r as any).pointsPerUnit ?? 0,
          fixedPoints: (r as any).fixedPoints ?? null,
          isActive: true,
        },
      });
    }
  }

  for (const g of CUSTOMER_GROUPS) {
    await prisma.customerGroup.upsert({
      where: { name: g },
      update: {},
      create: { name: g },
    });
  }

  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  for (const c of COUPONS) {
    await prisma.coupon.upsert({
      where: { code: c.code },
      update: {},
      create: {
        code: c.code,
        type: c.type,
        value: c.value,
        minOrderAmount: c.minOrderAmount ?? 0,
        maxDiscount: c.maxDiscount ?? null,
        usageLimit: c.usageLimit ?? 1,
        perUserLimit: 1,
        isActive: true,
        startDate: now,
        endDate: in30Days,
      },
    });
  }

  const featuredProducts = await prisma.product.findMany({
    where: { featured: true },
    take: 3,
  });
  if (featuredProducts.length) {
    let sale = await prisma.flashSale.findFirst({
      where: { name: 'Deraigo Weekend Flash Sale' },
    });
    if (!sale) {
      sale = await prisma.flashSale.create({
        data: {
          name: 'Deraigo Weekend Flash Sale',
          description:
            'Up to 25% off best-selling activewear, this weekend only',
          startsAt: now,
          endsAt: in30Days,
          isActive: true,
        },
      });
    }
    for (const p of featuredProducts) {
      const exists = await prisma.flashSaleItem.findFirst({
        where: { flashSaleId: sale.id, productId: p.id },
      });
      if (!exists) {
        await prisma.flashSaleItem.create({
          data: {
            flashSaleId: sale.id,
            productId: p.id,
            salePrice: Math.round(Number(p.price) * 0.75),
            stockLimit: 50,
          },
        });
      }
    }
  }

  // Banner — only if model exists in schema
  try {
    for (const b of BANNERS) {
      const existing = await prisma.banner.findFirst({
        where: { title: b.title },
      });
      if (!existing) {
        await prisma.banner.create({
          data: {
            title: b.title,
            subtitle: b.subtitle,
            image: b.image,
            position: b.position,
            isActive: true,
          },
        });
      }
    }
  } catch {
    logger.warn('Banner model not in schema — skipped.');
  }

  logger.log(
    'Seeded membership, points, groups, coupons, flash sale, banners.',
  );
}
