import { Logger } from '@nestjs/common';
import { Prisma, PrismaClient } from '../../../generated/prisma/client';

const logger = new Logger('seedCatalog');
const d = (n: number) => new Prisma.Decimal(n);

/**
 * Brands, sizes, colors, categories, sample products (traditional + activewear + innerwear).
 * Idempotent via unique slug/name.
 */
export async function seedCatalog(prisma: PrismaClient) {
  // ── Brands ──
  const brandNames = [
    'Deraigo Essentials',
    'Lahore Linen',
    'Karachi Cotton',
    'Punjab Pret',
    'Islamabad Apparel',
    'Deraigo Active',
    'Comfort Wear PK',
  ];
  const brands: Record<string, string> = {};
  for (const name of brandNames) {
    const b = await prisma.brand.upsert({
      where: { name },
      update: {},
      create: {
        name,
        logo: `https://cdn.deraigo.pk/brands/${name.toLowerCase().replace(/\s+/g, '-')}.png`,
        isActive: true,
      },
    });
    brands[name] = b.id;
  }

  // ── Sizes ──
  const sizeNames = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL'];
  const sizes: Record<string, string> = {};
  for (let i = 0; i < sizeNames.length; i++) {
    const s = await prisma.size.upsert({
      where: { name: sizeNames[i] },
      update: { sortOrder: i + 1 },
      create: { name: sizeNames[i], sortOrder: i + 1, isActive: true },
    });
    sizes[sizeNames[i]] = s.id;
  }

  // ── Colors ──
  const colorDefs = [
    { name: 'Black', hexCode: '#000000' },
    { name: 'White', hexCode: '#FFFFFF' },
    { name: 'Navy Blue', hexCode: '#000080' },
    { name: 'Maroon', hexCode: '#800000' },
    { name: 'Olive Green', hexCode: '#556B2F' },
    { name: 'Grey', hexCode: '#808080' },
    { name: 'Red', hexCode: '#DC143C' },
    { name: 'Teal', hexCode: '#008080' },
    { name: 'Pink', hexCode: '#FF69B4' },
    { name: 'Royal Blue', hexCode: '#4169E1' },
  ];
  const colors: Record<string, string> = {};
  for (const c of colorDefs) {
    const row = await prisma.color.upsert({
      where: { name: c.name },
      update: { hexCode: c.hexCode },
      create: { ...c, isActive: true },
    });
    colors[c.name] = row.id;
  }

  // ── Categories (tree) ──
  async function upsertCat(
    name: string,
    slug: string,
    parentId?: string,
    featured = false,
  ) {
    return prisma.category.upsert({
      where: { slug },
      update: { name, featured, status: 'ACTIVE' },
      create: {
        name,
        slug,
        parentCategoryId: parentId,
        featured,
        status: 'ACTIVE',
      },
    });
  }

  const catMen = await upsertCat('Men', 'men', undefined, true);
  const catWomen = await upsertCat('Women', 'women', undefined, true);
  const catKids = await upsertCat('Kids', 'kids');
  const catAccessories = await upsertCat('Accessories', 'accessories');

  const sub: Record<string, string> = {};
  const subs: [string, string, string, boolean?][] = [
    ['Kurtas', 'men-kurtas', catMen.id, true],
    ['Shalwar Kameez', 'men-shalwar-kameez', catMen.id],
    ['Casual Shirts', 'men-casual-shirts', catMen.id],
    ['Waistcoats', 'men-waistcoats', catMen.id],
    ['Activewear', 'men-activewear', catMen.id, true],
    ['Innerwear', 'men-innerwear', catMen.id],
    ['Lawn Suits', 'women-lawn', catWomen.id, true],
    ['Pret Wear', 'women-pret', catWomen.id],
    ['Abayas', 'women-abayas', catWomen.id],
    ['Dupattas', 'women-dupattas', catWomen.id],
    ['Activewear', 'women-activewear', catWomen.id, true],
    ['Innerwear', 'women-innerwear', catWomen.id],
    ['Boys Wear', 'kids-boys', catKids.id],
    ['Girls Wear', 'kids-girls', catKids.id],
    ['Activewear', 'kids-activewear', catKids.id],
    ['Innerwear', 'kids-innerwear', catKids.id],
    ['Caps & Topis', 'accessories-caps', catAccessories.id],
    ['Bags', 'accessories-bags', catAccessories.id],
  ];
  for (const [name, slug, parentId, featured] of subs) {
    const c = await upsertCat(name, slug, parentId, featured);
    sub[slug] = c.id;
  }

  // ── Warehouses ──
  const whLahore = await prisma.warehouse.upsert({
    where: { name: 'Lahore Main Warehouse' },
    update: {},
    create: {
      name: 'Lahore Main Warehouse',
      address: 'Sundar Industrial Estate',
      city: 'Lahore',
      isDefault: true,
      isActive: true,
    },
  });
  await prisma.warehouse.upsert({
    where: { name: 'Karachi Distribution Center' },
    update: {},
    create: {
      name: 'Karachi Distribution Center',
      address: 'Korangi Industrial Area',
      city: 'Karachi',
      isActive: true,
    },
  });

  // ── Products ──
  type ProdDef = {
    name: string;
    slug: string;
    catSlug: string;
    brand: string;
    price: number;
    compare: number;
    gender: string;
    tags: string[];
  };

  const productDefs: ProdDef[] = [
    // Men traditional
    {
      name: 'Premium Cotton Kurta',
      slug: 'premium-cotton-kurta',
      catSlug: 'men-kurtas',
      brand: 'Deraigo Essentials',
      price: 3499,
      compare: 4499,
      gender: 'Men',
      tags: ['kurta', 'cotton', 'eid'],
    },
    {
      name: 'Embroidered Shalwar Kameez',
      slug: 'embroidered-shalwar-kameez',
      catSlug: 'men-shalwar-kameez',
      brand: 'Lahore Linen',
      price: 5999,
      compare: 7499,
      gender: 'Men',
      tags: ['shalwar', 'formal'],
    },
    {
      name: 'Slim Fit Casual Shirt',
      slug: 'slim-fit-casual-shirt',
      catSlug: 'men-casual-shirts',
      brand: 'Karachi Cotton',
      price: 2499,
      compare: 2999,
      gender: 'Men',
      tags: ['shirt', 'casual'],
    },
    {
      name: 'Classic Waistcoat',
      slug: 'classic-waistcoat',
      catSlug: 'men-waistcoats',
      brand: 'Deraigo Essentials',
      price: 4499,
      compare: 5499,
      gender: 'Men',
      tags: ['waistcoat', 'wedding'],
    },
    {
      name: 'Linen Summer Kurta',
      slug: 'linen-summer-kurta',
      catSlug: 'men-kurtas',
      brand: 'Lahore Linen',
      price: 4299,
      compare: 5299,
      gender: 'Men',
      tags: ['linen', 'summer'],
    },
    {
      name: 'Formal Trouser',
      slug: 'formal-trouser',
      catSlug: 'men-casual-shirts',
      brand: 'Karachi Cotton',
      price: 2999,
      compare: 3499,
      gender: 'Men',
      tags: ['trouser', 'formal'],
    },
    // Men activewear
    {
      name: 'Men Performance T-Shirt',
      slug: 'men-performance-tshirt',
      catSlug: 'men-activewear',
      brand: 'Deraigo Active',
      price: 1899,
      compare: 2499,
      gender: 'Men',
      tags: ['activewear', 'gym', 'dryfit'],
    },
    {
      name: 'Men Training Shorts',
      slug: 'men-training-shorts',
      catSlug: 'men-activewear',
      brand: 'Deraigo Active',
      price: 1599,
      compare: 1999,
      gender: 'Men',
      tags: ['activewear', 'gym', 'shorts'],
    },
    {
      name: 'Men Tracksuit Set',
      slug: 'men-tracksuit-set',
      catSlug: 'men-activewear',
      brand: 'Deraigo Active',
      price: 4499,
      compare: 5499,
      gender: 'Men',
      tags: ['activewear', 'tracksuit'],
    },
    {
      name: 'Men Compression Tights',
      slug: 'men-compression-tights',
      catSlug: 'men-activewear',
      brand: 'Deraigo Active',
      price: 2199,
      compare: 2799,
      gender: 'Men',
      tags: ['activewear', 'compression'],
    },
    {
      name: 'Men Hoodie Active',
      slug: 'men-hoodie-active',
      catSlug: 'men-activewear',
      brand: 'Deraigo Active',
      price: 3299,
      compare: 3999,
      gender: 'Men',
      tags: ['activewear', 'hoodie'],
    },
    // Men innerwear
    {
      name: 'Men Cotton Briefs (Pack of 3)',
      slug: 'men-cotton-briefs-3pk',
      catSlug: 'men-innerwear',
      brand: 'Comfort Wear PK',
      price: 999,
      compare: 1299,
      gender: 'Men',
      tags: ['innerwear', 'briefs'],
    },
    {
      name: 'Men Boxer Briefs (Pack of 2)',
      slug: 'men-boxer-briefs-2pk',
      catSlug: 'men-innerwear',
      brand: 'Comfort Wear PK',
      price: 1199,
      compare: 1499,
      gender: 'Men',
      tags: ['innerwear', 'boxers'],
    },
    {
      name: 'Men Vest / Undershirt (Pack of 2)',
      slug: 'men-vest-2pk',
      catSlug: 'men-innerwear',
      brand: 'Comfort Wear PK',
      price: 899,
      compare: 1199,
      gender: 'Men',
      tags: ['innerwear', 'vest'],
    },
    {
      name: 'Men Thermal Inner Set',
      slug: 'men-thermal-inner-set',
      catSlug: 'men-innerwear',
      brand: 'Comfort Wear PK',
      price: 2499,
      compare: 2999,
      gender: 'Men',
      tags: ['innerwear', 'thermal'],
    },
    // Women traditional
    {
      name: '3-Piece Lawn Suit',
      slug: '3-piece-lawn-suit',
      catSlug: 'women-lawn',
      brand: 'Punjab Pret',
      price: 7999,
      compare: 9999,
      gender: 'Women',
      tags: ['lawn', 'summer'],
    },
    {
      name: 'Ready-to-Wear Pret Kurti',
      slug: 'pret-kurti',
      catSlug: 'women-pret',
      brand: 'Punjab Pret',
      price: 3999,
      compare: 4999,
      gender: 'Women',
      tags: ['pret', 'kurti'],
    },
    {
      name: 'Elegant Black Abaya',
      slug: 'elegant-black-abaya',
      catSlug: 'women-abayas',
      brand: 'Islamabad Apparel',
      price: 5499,
      compare: 6499,
      gender: 'Women',
      tags: ['abaya', 'modest'],
    },
    {
      name: 'Chiffon Dupatta',
      slug: 'chiffon-dupatta',
      catSlug: 'women-dupattas',
      brand: 'Lahore Linen',
      price: 1499,
      compare: 1999,
      gender: 'Women',
      tags: ['dupatta'],
    },
    {
      name: 'Printed Lawn 2-Piece',
      slug: 'printed-lawn-2piece',
      catSlug: 'women-lawn',
      brand: 'Punjab Pret',
      price: 5499,
      compare: 6999,
      gender: 'Women',
      tags: ['lawn', 'printed'],
    },
    // Women activewear
    {
      name: 'Women Sports Bra',
      slug: 'women-sports-bra',
      catSlug: 'women-activewear',
      brand: 'Deraigo Active',
      price: 1699,
      compare: 2199,
      gender: 'Women',
      tags: ['activewear', 'sports-bra'],
    },
    {
      name: 'Women Yoga Leggings',
      slug: 'women-yoga-leggings',
      catSlug: 'women-activewear',
      brand: 'Deraigo Active',
      price: 2299,
      compare: 2899,
      gender: 'Women',
      tags: ['activewear', 'leggings', 'yoga'],
    },
    {
      name: 'Women Gym Tank Top',
      slug: 'women-gym-tank-top',
      catSlug: 'women-activewear',
      brand: 'Deraigo Active',
      price: 1499,
      compare: 1899,
      gender: 'Women',
      tags: ['activewear', 'tank'],
    },
    {
      name: 'Women Tracksuit Set',
      slug: 'women-tracksuit-set',
      catSlug: 'women-activewear',
      brand: 'Deraigo Active',
      price: 3999,
      compare: 4999,
      gender: 'Women',
      tags: ['activewear', 'tracksuit'],
    },
    {
      name: 'Women Running Shorts',
      slug: 'women-running-shorts',
      catSlug: 'women-activewear',
      brand: 'Deraigo Active',
      price: 1399,
      compare: 1799,
      gender: 'Women',
      tags: ['activewear', 'shorts'],
    },
    // Women innerwear
    {
      name: 'Women Cotton Briefs (Pack of 3)',
      slug: 'women-cotton-briefs-3pk',
      catSlug: 'women-innerwear',
      brand: 'Comfort Wear PK',
      price: 899,
      compare: 1199,
      gender: 'Women',
      tags: ['innerwear', 'briefs'],
    },
    {
      name: 'Women Soft Cup Bra',
      slug: 'women-soft-cup-bra',
      catSlug: 'women-innerwear',
      brand: 'Comfort Wear PK',
      price: 1299,
      compare: 1699,
      gender: 'Women',
      tags: ['innerwear', 'bra'],
    },
    {
      name: 'Women Camisole / Slip',
      slug: 'women-camisole',
      catSlug: 'women-innerwear',
      brand: 'Comfort Wear PK',
      price: 999,
      compare: 1299,
      gender: 'Women',
      tags: ['innerwear', 'camisole'],
    },
    {
      name: 'Women Thermal Inner Set',
      slug: 'women-thermal-inner-set',
      catSlug: 'women-innerwear',
      brand: 'Comfort Wear PK',
      price: 2299,
      compare: 2799,
      gender: 'Women',
      tags: ['innerwear', 'thermal'],
    },
    // Kids
    {
      name: 'Boys Cotton Kurta Set',
      slug: 'boys-cotton-kurta-set',
      catSlug: 'kids-boys',
      brand: 'Deraigo Essentials',
      price: 2799,
      compare: 3299,
      gender: 'Kids',
      tags: ['kids', 'boys', 'kurta'],
    },
    {
      name: 'Girls Fancy Frock',
      slug: 'girls-fancy-frock',
      catSlug: 'kids-girls',
      brand: 'Punjab Pret',
      price: 3299,
      compare: 3999,
      gender: 'Kids',
      tags: ['kids', 'girls', 'frock'],
    },
    {
      name: 'Kids Sports T-Shirt',
      slug: 'kids-sports-tshirt',
      catSlug: 'kids-activewear',
      brand: 'Deraigo Active',
      price: 999,
      compare: 1299,
      gender: 'Kids',
      tags: ['kids', 'activewear'],
    },
    {
      name: 'Kids Tracksuit Set',
      slug: 'kids-tracksuit-set',
      catSlug: 'kids-activewear',
      brand: 'Deraigo Active',
      price: 2499,
      compare: 2999,
      gender: 'Kids',
      tags: ['kids', 'tracksuit'],
    },
    {
      name: 'Kids Cotton Briefs (Pack of 3)',
      slug: 'kids-cotton-briefs-3pk',
      catSlug: 'kids-innerwear',
      brand: 'Comfort Wear PK',
      price: 699,
      compare: 899,
      gender: 'Kids',
      tags: ['kids', 'innerwear'],
    },
    {
      name: 'Kids Vest (Pack of 2)',
      slug: 'kids-vest-2pk',
      catSlug: 'kids-innerwear',
      brand: 'Comfort Wear PK',
      price: 599,
      compare: 799,
      gender: 'Kids',
      tags: ['kids', 'vest'],
    },
    // Accessories
    {
      name: 'Embroidered Prayer Cap',
      slug: 'embroidered-prayer-cap',
      catSlug: 'accessories-caps',
      brand: 'Deraigo Essentials',
      price: 599,
      compare: 799,
      gender: 'Unisex',
      tags: ['cap', 'topi'],
    },
    {
      name: 'Leather Crossbody Bag',
      slug: 'leather-crossbody-bag',
      catSlug: 'accessories-bags',
      brand: 'Islamabad Apparel',
      price: 4599,
      compare: 5499,
      gender: 'Unisex',
      tags: ['bag', 'leather'],
    },
  ];

  let created = 0;
  for (const p of productDefs) {
    const existing = await prisma.product.findUnique({
      where: { slug: p.slug },
    });
    if (existing) continue;

    const prod = await prisma.product.create({
      data: {
        name: p.name,
        slug: p.slug,
        sku: `DRG-${p.slug.slice(0, 10).toUpperCase()}`,
        shortDescription: `High quality ${p.name} — made for Pakistani style.`,
        description: `${p.name} crafted with premium fabric. Designed for comfort and durability.`,
        categoryId: sub[p.catSlug],
        brandId: brands[p.brand],
        tags: p.tags,
        gender: p.gender,
        price: d(p.price),
        comparePrice: d(p.compare),
        costPrice: d(Math.round(p.price * 0.55)),
        stock: 50,
        lowStockThreshold: 10,
        thumbnail: `https://cdn.deraigo.pk/products/${p.slug}/thumb.jpg`,
        images: [
          `https://cdn.deraigo.pk/products/${p.slug}/1.jpg`,
          `https://cdn.deraigo.pk/products/${p.slug}/2.jpg`,
        ],
        seoTitle: `${p.name} | Deraigo`,
        seoDescription: `Buy ${p.name} online in Pakistan.`,
        status: 'ACTIVE',
        featured: p.tags.includes('eid') || p.tags.includes('activewear'),
      },
    });

    await prisma.productImage.createMany({
      data: [
        {
          productId: prod.id,
          url: `https://cdn.deraigo.pk/products/${p.slug}/1.jpg`,
          altText: p.name,
          sortOrder: 0,
        },
        {
          productId: prod.id,
          url: `https://cdn.deraigo.pk/products/${p.slug}/2.jpg`,
          altText: `${p.name} detail`,
          sortOrder: 1,
        },
      ],
    });

    // Simple variants: S/M/L × Black/White (or Navy)
    const sizeSubset = ['S', 'M', 'L', 'XL'];
    const colorSubset = p.tags.includes('activewear')
      ? ['Black', 'Navy Blue', 'Grey']
      : ['Black', 'White', 'Navy Blue'];

    for (const sz of sizeSubset) {
      for (const col of colorSubset) {
        const sku = `${prod.sku}-${sz}-${col.slice(0, 3).toUpperCase()}`;
        const existingV = await prisma.productVariant.findUnique({
          where: { sku },
        });
        if (existingV) continue;

        const variant = await prisma.productVariant.create({
          data: {
            productId: prod.id,
            sku,
            sizeId: sizes[sz],
            colorId: colors[col],
            sizeName: sz,
            colorName: col,
            price: d(p.price),
            stock: 20,
            lowStockAt: 5,
            trackInventory: true,
          },
        });

        await prisma.warehouseStock.upsert({
          where: {
            warehouseId_variantId: {
              warehouseId: whLahore.id,
              variantId: variant.id,
            },
          },
          update: {},
          create: {
            warehouseId: whLahore.id,
            variantId: variant.id,
            quantity: 15,
            reserved: 0,
          },
        });
      }
    }
    created++;
  }

  logger.log(
    `Catalog seeded (${created} new products, brands/sizes/colors/categories upserted).`,
  );
}
