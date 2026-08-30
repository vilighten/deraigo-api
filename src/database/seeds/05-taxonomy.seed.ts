import { Logger } from '@nestjs/common';
import { PrismaClient, CategoryStatus } from '../../generated/prisma/client';
import {
  COLORS,
  CLOTHING_SIZES,
  SOCK_SIZES,
  unsplash,
  IMG,
} from './data/constants';

const logger = new Logger('seedTaxonomy');

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/&/g, 'and')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

export async function seedTaxonomy(prisma: PrismaClient): Promise<void> {
  // ── Brand ──
  await prisma.brand.upsert({
    where: { name: 'Deraigo' },
    update: {},
    create: {
      name: 'Deraigo',
      logo: unsplash(IMG.womensBlackSportsBra, 200, 200),
      isActive: true,
    },
  });

  // ── Colors ──
  for (const c of COLORS) {
    await prisma.color.upsert({
      where: { name: c.name },
      update: { hexCode: c.hexCode },
      create: { name: c.name, hexCode: c.hexCode },
    });
  }

  // ── Sizes ──
  let sortOrder = 0;
  for (const s of [...CLOTHING_SIZES, ...SOCK_SIZES]) {
    await prisma.size.upsert({
      where: { name: s },
      update: {},
      create: { name: s, sortOrder: sortOrder++ },
    });
  }

  // ── Category tree (Women / Men / Unisex) ──
  const tree: Record<string, string[]> = {
    Women: [
      'Sports Bras',
      'Leggings & Tights',
      'Shorts',
      'Tank Tops',
      'Sports Underwear',
    ],
    Men: [
      'Boxers & Briefs',
      'Gym Shorts',
      'T-Shirts & Tanks',
      'Joggers & Sweatpants',
      'Compression Wear',
    ],
    Unisex: ['Hoodies & Jackets', 'Socks', 'Gym Accessories'],
  };

  for (const [parentName, children] of Object.entries(tree)) {
    const parent = await prisma.category.upsert({
      where: { slug: slugify(parentName) },
      update: {},
      create: {
        name: parentName,
        slug: slugify(parentName),
        featured: true,
        status: CategoryStatus.ACTIVE,
      },
    });

    for (const childName of children) {
      await prisma.category.upsert({
        where: { slug: slugify(`${parentName}-${childName}`) },
        update: {},
        create: {
          name: childName,
          slug: slugify(`${parentName}-${childName}`),
          parentCategoryId: parent.id,
          status: CategoryStatus.ACTIVE,
        },
      });
    }
  }

  // ── Collections (curated, manually ordered) ──
  for (const [i, c] of [
    { name: 'New Arrivals', description: 'Freshly dropped this month' },
    { name: 'Best Sellers', description: 'Most-loved Deraigo staples' },
    { name: 'Summer Edit', description: 'Lightweight breathable activewear' },
    {
      name: 'Insider Exclusives',
      description: 'Early access for Insider members',
    },
  ].entries()) {
    await prisma.collection.upsert({
      where: { slug: slugify(c.name) },
      update: {},
      create: {
        name: c.name,
        slug: slugify(c.name),
        description: c.description,
        sortOrder: i,
      },
    });
  }

  // ── Tags ──
  for (const t of [
    'seamless',
    'high-waist',
    'breathable',
    'compression',
    'quick-dry',
    'padded',
    'cotton-blend',
    'moisture-wicking',
  ]) {
    await prisma.tag.upsert({
      where: { slug: slugify(t) },
      update: {},
      create: { name: t, slug: slugify(t) },
    });
  }

  logger.log('Seeded brand, colors, sizes, category tree, collections, tags.');
}
