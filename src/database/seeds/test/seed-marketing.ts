import { Logger } from '@nestjs/common';
import { Prisma, PrismaClient } from '../../../generated/prisma/client';

const logger = new Logger('seedMarketing');
const d = (n: number) => new Prisma.Decimal(n);

/**
 * Coupons, banners, FAQs, tax rates, customer groups.
 * Idempotent via unique codes/names.
 */
export async function seedMarketing(prisma: PrismaClient) {
  // Coupons
  await prisma.coupon.upsert({
    where: { code: 'EID2026' },
    update: {},
    create: {
      code: 'EID2026',
      type: 'PERCENTAGE',
      value: d(15),
      minOrderAmount: d(3000),
      maxDiscount: d(1500),
      usageLimit: 500,
      perUserLimit: 1,
      isActive: true,
      startDate: new Date(),
      endDate: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000),
    },
  });

  await prisma.coupon.upsert({
    where: { code: 'WELCOME500' },
    update: {},
    create: {
      code: 'WELCOME500',
      type: 'FIXED',
      value: d(500),
      minOrderAmount: d(2500),
      usageLimit: 1000,
      perUserLimit: 1,
      isActive: true,
    },
  });

  await prisma.coupon.upsert({
    where: { code: 'FREESHIP' },
    update: {},
    create: {
      code: 'FREESHIP',
      type: 'FIXED',
      value: d(200),
      minOrderAmount: d(0),
      usageLimit: 9999,
      perUserLimit: 3,
      isActive: true,
    },
  });

  // Customer groups
  await prisma.customerGroup.upsert({
    where: { name: 'VIP' },
    update: {},
    create: { name: 'VIP', description: 'High-value customers' },
  });
  await prisma.customerGroup.upsert({
    where: { name: 'New Arrivals' },
    update: {},
    create: { name: 'New Arrivals', description: 'Recently registered' },
  });
  await prisma.customerGroup.upsert({
    where: { name: 'Insider Members' },
    update: {},
    create: {
      name: 'Insider Members',
      description: 'Active membership holders',
    },
  });

  // Banners (no unique key — check by title)
  const bannerTitle = 'Eid Collection 2026';
  const existingBanner = await prisma.banner.findFirst({
    where: { title: bannerTitle },
  });
  if (!existingBanner) {
    await prisma.banner.create({
      data: {
        title: bannerTitle,
        subtitle: 'Up to 30% off on kurtas & lawn',
        image: 'https://cdn.deraigo.pk/banners/eid2026.jpg',
        link: '/collections/eid',
        position: 'HOME',
        isActive: true,
      },
    });
  }

  // FAQs
  const faqs = [
    {
      question: 'Delivery kitne din mein hoti hai?',
      answer:
        'Major cities (Lahore, Karachi, Islamabad) mein 2-4 din. Baqi Pakistan 4-7 din.',
      category: 'Shipping',
      sortOrder: 1,
    },
    {
      question: 'Return policy kya hai?',
      answer:
        'Delivery ke 7 din ke andar return request kar sakte hain agar product unused ho.',
      category: 'Returns',
      sortOrder: 2,
    },
    {
      question: 'COD available hai?',
      answer: 'Haan, Cash on Delivery Pakistan bhar mein available hai.',
      category: 'Payment',
      sortOrder: 3,
    },
  ];
  for (const f of faqs) {
    const exists = await prisma.faqItem.findFirst({
      where: { question: f.question },
    });
    if (!exists) {
      await prisma.faqItem.create({ data: { ...f, isPublished: true } });
    }
  }

  // Tax rates — by name
  const punjab = await prisma.state.findFirst({ where: { name: 'Punjab' } });
  const sindh = await prisma.state.findFirst({ where: { name: 'Sindh' } });

  const taxDefs = [
    { name: 'Sales Tax - Punjab', stateId: punjab?.id ?? null, rate: 16 },
    { name: 'Sales Tax - Sindh', stateId: sindh?.id ?? null, rate: 13 },
    { name: 'National Default', stateId: null, rate: 5 },
  ];
  for (const t of taxDefs) {
    const exists = await prisma.taxRate.findFirst({ where: { name: t.name } });
    if (!exists) {
      await prisma.taxRate.create({
        data: {
          name: t.name,
          stateId: t.stateId,
          ratePercentage: t.rate,
          isActive: true,
        },
      });
    }
  }

  // CMS pages
  const pages = [
    { title: 'About Us', slug: 'about', template: 'DEFAULT' as const },
    {
      title: 'Privacy Policy',
      slug: 'privacy-policy',
      template: 'LEGAL' as const,
    },
    { title: 'Terms of Service', slug: 'terms', template: 'LEGAL' as const },
    {
      title: 'Shipping & Returns',
      slug: 'shipping-returns',
      template: 'DEFAULT' as const,
    },
  ];
  for (const p of pages) {
    await prisma.page.upsert({
      where: { slug: p.slug },
      update: {},
      create: {
        title: p.title,
        slug: p.slug,
        content: `<p>${p.title} content for Deraigo.</p>`,
        template: p.template,
        status: 'PUBLISHED',
        isPublished: true,
        publishedAt: new Date(),
        showInFooter: true,
      },
    });
  }

  logger.log('Marketing (coupons, banners, FAQs, tax, pages) seeded.');
}
