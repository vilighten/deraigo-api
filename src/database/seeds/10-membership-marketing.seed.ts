import { Logger } from '@nestjs/common';
import {
  PrismaClient,
  PointRuleTrigger,
  CouponType,
  BannerPosition,
} from '../../generated/prisma/client';

const logger = new Logger('seedMembershipMarketing');

export async function seedMembershipAndMarketing(
  prisma: PrismaClient,
): Promise<void> {
  // ── Membership plans ──
  const plans = [
    {
      name: 'Insider Basic',
      price: 0,
      durationDays: 365,
      features: { freeShipping: false, earlyAccess: false },
    },
    {
      name: 'Insider Plus',
      price: 1999,
      durationDays: 365,
      features: {
        freeShipping: true,
        earlyAccess: true,
        pointsMultiplier: 1.5,
      },
    },
  ];
  for (const p of plans) {
    await prisma.membershipPlan.upsert({
      where: { name: p.name },
      update: {},
      create: { ...p },
    });
  }

  // ── Point rules ──
  const pointRules: Array<{
    name: string;
    trigger: PointRuleTrigger;
    pointsPerUnit?: number;
    fixedPoints?: number;
  }> = [
    {
      name: 'Points per PKR 100 spent',
      trigger: PointRuleTrigger.ORDER_AMOUNT,
      pointsPerUnit: 1,
    },
    {
      name: 'Signup bonus',
      trigger: PointRuleTrigger.SIGNUP,
      fixedPoints: 100,
    },
    {
      name: 'Referral bonus',
      trigger: PointRuleTrigger.REFERRAL,
      fixedPoints: 250,
    },
    {
      name: 'Birthday bonus',
      trigger: PointRuleTrigger.BIRTHDAY,
      fixedPoints: 200,
    },
    {
      name: 'Review submitted',
      trigger: PointRuleTrigger.REVIEW_SUBMITTED,
      fixedPoints: 50,
    },
  ];
  for (const r of pointRules) {
    const existing = await prisma.pointRule.findFirst({
      where: { name: r.name },
    });
    if (!existing) {
      await prisma.pointRule.create({
        data: {
          name: r.name,
          trigger: r.trigger,
          pointsPerUnit: r.pointsPerUnit ?? 0,
          fixedPoints: r.fixedPoints ?? null,
          isActive: true,
        },
      });
    }
  }

  // ── Customer groups ──
  const groups = ['VIP Customers', 'First-Time Buyers', 'Wholesale Partners'];
  for (const g of groups) {
    await prisma.customerGroup.upsert({
      where: { name: g },
      update: {},
      create: { name: g },
    });
  }

  // ── Coupons ──
  const now = new Date();
  const in30Days = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000);

  const coupons: Array<{
    code: string;
    type: CouponType;
    value: number;
    minOrderAmount?: number;
    maxDiscount?: number;
    usageLimit?: number;
  }> = [
    {
      code: 'WELCOME10',
      type: CouponType.PERCENTAGE,
      value: 10,
      minOrderAmount: 2000,
      maxDiscount: 1000,
      usageLimit: 1000,
    },
    {
      code: 'FREESHIP',
      type: CouponType.FIXED,
      value: 250,
      minOrderAmount: 3000,
      usageLimit: 500,
    },
    {
      code: 'INSIDER20',
      type: CouponType.PERCENTAGE,
      value: 20,
      minOrderAmount: 5000,
      maxDiscount: 2000,
      usageLimit: 200,
    },
  ];
  for (const c of coupons) {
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

  // ── Flash sale on 3 featured products ──
  const featuredProducts = await prisma.product.findMany({
    where: { featured: true },
    take: 3,
  });
  if (featuredProducts.length) {
    const existingSale = await prisma.flashSale.findFirst({
      where: { name: 'Deraigo Weekend Flash Sale' },
    });
    const sale =
      existingSale ??
      (await prisma.flashSale.create({
        data: {
          name: 'Deraigo Weekend Flash Sale',
          description:
            'Up to 25% off best-selling activewear, this weekend only',
          startsAt: now,
          endsAt: in30Days,
          isActive: true,
        },
      }));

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

  // ── Banners ──
  const banners = [
    {
      title: 'New Season Activewear',
      subtitle: 'Move freely. Train harder.',
      position: BannerPosition.HOME,
    },
    {
      title: 'Up to 25% Off',
      subtitle: 'This weekend only',
      position: BannerPosition.HOME,
    },
    {
      title: "Men's Essentials",
      subtitle: 'Everyday comfort, redefined',
      position: BannerPosition.CATEGORY,
    },
  ];
  for (const b of banners) {
    const existing = await prisma.banner.findFirst({
      where: { title: b.title },
    });
    if (!existing) {
      await prisma.banner.create({
        data: {
          title: b.title,
          subtitle: b.subtitle,
          image:
            'https://images.unsplash.com/photo-1645318801217-143533cb559f?auto=format&fit=crop&w=1600&h=600&q=80',
          position: b.position,
          isActive: true,
        },
      });
    }
  }

  // ── Newsletter subscribers ──
  const subscribers = [
    'fatima.k@example.pk',
    'ahmed.raza@example.pk',
    'ayesha.n@example.pk',
  ];
  for (const email of subscribers) {
    await prisma.newsletter.upsert({
      where: { email },
      update: {},
      create: {
        email,
        unsubscribeToken: `unsub-${email.split('@')[0]}-${Date.now()}`,
      },
    });
  }

  logger.log(
    'Seeded membership plans, point rules, customer groups, coupons, flash sale, banners, newsletter.',
  );
}
