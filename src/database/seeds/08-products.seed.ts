import { Logger } from '@nestjs/common';
import {
  PrismaClient,
  ProductStatus,
  StockMovementType,
} from '../../generated/prisma/client';
import { IMG, unsplash } from './data/constants';
import { slugify } from './06-taxonomy.seed';

const logger = new Logger('seedProducts');

interface ProductDef {
  name: string;
  categorySlug: string; // must match slug produced in 02-taxonomy.seed.ts
  shortDescription: string;
  description: string;
  price: number;
  comparePrice?: number;
  gender: 'Women' | 'Men' | 'Unisex';
  images: string[]; // keys into IMG
  colors: string[]; // subset of COLORS names
  sizes: string[]; // subset of CLOTHING_SIZES / SOCK_SIZES
  tags: string[];
  featured?: boolean;
}

const PRODUCTS: ProductDef[] = [
  // ── Women · Sports Bras ──
  {
    name: 'Seamless Racerback Sports Bra',
    categorySlug: 'women-sports-bras',
    shortDescription: 'Medium-impact seamless racerback for everyday training',
    description:
      'Our best-selling seamless racerback sports bra offers medium-impact support with a soft, breathable knit that moves with you through every rep, run, and stretch.',
    price: 2490,
    comparePrice: 2990,
    gender: 'Women',
    images: [IMG.womensBlackSportsBra, IMG.womensGreenSportsBra],
    colors: ['Jet Black', 'Olive Green', 'Blush Pink'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['seamless', 'breathable', 'padded'],
    featured: true,
  },
  {
    name: 'High-Impact Zip Front Sports Bra',
    categorySlug: 'women-sports-bras',
    shortDescription: 'High-support zip-front bra for HIIT and running',
    description:
      'Engineered for high-impact activity, this zip-front sports bra locks in support with a wide underband and moisture-wicking mesh panels for breathability.',
    price: 3290,
    gender: 'Women',
    images: [IMG.womensOrangeSportsBra, IMG.womensCapSportsBra],
    colors: ['Jet Black', 'Wine Red', 'Mustard'],
    sizes: ['XS', 'S', 'M', 'L'],
    tags: ['compression', 'moisture-wicking'],
  },
  {
    name: 'Padded Strappy Yoga Bra',
    categorySlug: 'women-sports-bras',
    shortDescription: 'Low-impact strappy bra with removable pads',
    description:
      'A studio-friendly strappy bra with removable padding and a criss-cross back detail — built for yoga, pilates, and low-impact movement.',
    price: 2190,
    gender: 'Women',
    images: [IMG.womensPinkBikiniTop, IMG.womensBrownBraBrownLeggings],
    colors: ['Blush Pink', 'Beige', 'Grey Melange'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['padded', 'breathable'],
  },

  // ── Women · Leggings & Tights ──
  {
    name: 'High-Waist Seamless Leggings',
    categorySlug: 'women-leggings-and-tights',
    shortDescription: 'Squat-proof high-waist leggings with pocket',
    description:
      'Buttery-soft, squat-proof leggings with a sculpting high-waist band and a side pocket for your phone or card. Four-way stretch fabric moves with every workout.',
    price: 3990,
    comparePrice: 4590,
    gender: 'Women',
    images: [IMG.womensBlueLeggings, IMG.womensPinkSportsBraLeggings],
    colors: ['Jet Black', 'Navy Blue', 'Charcoal', 'Wine Red'],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    tags: ['high-waist', 'seamless', 'compression'],
    featured: true,
  },
  {
    name: '7/8 Length Training Tights',
    categorySlug: 'women-leggings-and-tights',
    shortDescription: 'Cropped 7/8 tights for running and gym',
    description:
      'A cropped 7/8 length training tight with flatlock seams to prevent chafing, finished with a hidden waistband pocket.',
    price: 3490,
    gender: 'Women',
    images: [IMG.womensBlackTankLeggingsYoga, IMG.womensSportsBraLeggingsYoga],
    colors: ['Jet Black', 'Grey Melange', 'Sky Blue'],
    sizes: ['XS', 'S', 'M', 'L'],
    tags: ['moisture-wicking', 'seamless'],
  },
  {
    name: 'Mesh Panel Running Leggings',
    categorySlug: 'women-leggings-and-tights',
    shortDescription: 'Breathable mesh-panel leggings for long runs',
    description:
      'Ventilated mesh panels behind the knee keep you cool on long runs, paired with a supportive compression fit through the waist and thigh.',
    price: 3690,
    gender: 'Women',
    images: [IMG.womensWhiteSportsBraPurpleLeggings, IMG.womanInField],
    colors: ['Charcoal', 'Navy Blue', 'Olive Green'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['breathable', 'compression'],
  },

  // ── Women · Shorts ──
  {
    name: 'Biker Shorts with Inner Pocket',
    categorySlug: 'women-shorts',
    shortDescription: 'High-waist biker shorts, 6-inch inseam',
    description:
      'Second-skin biker shorts with a wide, non-slip waistband and a discreet inner waistband pocket — perfect for cycling, gym, or layering under dresses.',
    price: 2290,
    gender: 'Women',
    images: [IMG.womensBrownBikini, IMG.womensBasketballCourt],
    colors: ['Jet Black', 'Beige', 'Maroon'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['high-waist', 'seamless'],
  },
  {
    name: 'Lightweight Running Shorts',
    categorySlug: 'women-shorts',
    shortDescription: 'Split-hem running shorts with liner',
    description:
      'Ultra-light running shorts with a built-in liner and a side split hem for a full range of motion on hot-weather runs.',
    price: 2590,
    gender: 'Women',
    images: [IMG.womensParkingLot, IMG.womensActivewearSitting],
    colors: ['Sky Blue', 'Jet Black', 'Mustard'],
    sizes: ['XS', 'S', 'M', 'L'],
    tags: ['breathable', 'quick-dry'],
  },

  // ── Women · Tank Tops ──
  {
    name: 'Cropped Ribbed Tank Top',
    categorySlug: 'women-tank-tops',
    shortDescription: 'Ribbed crop tank for studio and street',
    description:
      'A ribbed-knit cropped tank that layers perfectly over a sports bra — soft, stretchy, and cut for a flattering studio-to-street look.',
    price: 1890,
    gender: 'Women',
    images: [IMG.womensBlackTop, IMG.womensGymSportsBra],
    colors: ['Jet Black', 'Pure White', 'Blush Pink', 'Grey Melange'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['cotton-blend'],
  },
  {
    name: 'Racerback Muscle Tank',
    categorySlug: 'women-tank-tops',
    shortDescription: 'Loose-fit racerback tank for the gym',
    description:
      'A relaxed-fit racerback muscle tank in a lightweight jersey knit, built for airflow during heavy lifting sessions.',
    price: 1990,
    gender: 'Women',
    images: [IMG.groupActivewear, IMG.womensBlackWhiteOutfit],
    colors: ['Charcoal', 'Navy Blue', 'Pure White'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['breathable'],
  },

  // ── Women · Sports Underwear ──
  {
    name: 'Seamless No-Show Briefs (3-Pack)',
    categorySlug: 'women-sports-underwear',
    shortDescription: 'Everyday seamless briefs, pack of 3',
    description:
      'Tag-free, laser-cut seamless briefs designed to disappear under leggings — breathable cotton-blend gusset for all-day comfort. Sold as a 3-pack.',
    price: 2790,
    gender: 'Women',
    images: [IMG.womensWhiteOutfit],
    colors: ['Jet Black', 'Pure White', 'Beige'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['seamless', 'cotton-blend'],
  },

  // ── Men · Boxers & Briefs ──
  {
    name: 'Performance Trunks (3-Pack)',
    categorySlug: 'men-boxers-and-briefs',
    shortDescription: 'Breathable stretch trunks, pack of 3',
    description:
      'A stretch cotton-modal blend trunk with a supportive contour pouch and a wide comfort waistband. Sold as a 3-pack in core colors.',
    price: 3290,
    gender: 'Men',
    images: [IMG.mensDarkRoomActivewear, IMG.blackJacketYellowCap],
    colors: ['Jet Black', 'Navy Blue', 'Charcoal'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tags: ['cotton-blend', 'breathable'],
    featured: true,
  },
  {
    name: 'Classic Cotton Briefs (5-Pack)',
    categorySlug: 'men-boxers-and-briefs',
    shortDescription: 'Everyday cotton briefs, pack of 5',
    description:
      'Soft, breathable 100% combed-cotton briefs with a no-roll waistband — the Deraigo essential 5-pack for daily wear.',
    price: 3990,
    gender: 'Men',
    images: [IMG.adidasStyleShirt],
    colors: ['Jet Black', 'Pure White', 'Grey Melange', 'Navy Blue'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tags: ['cotton-blend'],
  },

  // ── Men · Gym Shorts ──
  {
    name: '2-in-1 Training Shorts',
    categorySlug: 'men-gym-shorts',
    shortDescription: 'Compression-lined training shorts',
    description:
      'A loose outer shell with a built-in compression liner — the go-to 2-in-1 short for lifting, running, and everything between.',
    price: 3190,
    gender: 'Men',
    images: [IMG.mensSoccerActivewear, IMG.bluePantsPinkShoes],
    colors: ['Jet Black', 'Charcoal', 'Olive Green'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tags: ['compression', 'quick-dry'],
  },
  {
    name: 'Mesh Basketball Shorts',
    categorySlug: 'men-gym-shorts',
    shortDescription: 'Lightweight mesh shorts with side pockets',
    description:
      'Breathable mesh basketball shorts with an elastic drawstring waist and deep side pockets for on-court and off-court wear.',
    price: 2790,
    gender: 'Men',
    images: [IMG.womensBasketballCourt],
    colors: ['Navy Blue', 'Jet Black', 'Wine Red'],
    sizes: ['S', 'M', 'L', 'XL'],
    tags: ['breathable'],
  },

  // ── Men · T-Shirts & Tanks ──
  {
    name: 'Dry-Fit Training Tee',
    categorySlug: 'men-t-shirts-and-tanks',
    shortDescription: 'Moisture-wicking crew neck training tee',
    description:
      'A moisture-wicking performance tee with flatlock seams and a relaxed athletic fit — built to keep you dry through your toughest sessions.',
    price: 2490,
    gender: 'Men',
    images: [IMG.mensDarkRoomActivewear],
    colors: ['Jet Black', 'Pure White', 'Charcoal', 'Sky Blue'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tags: ['moisture-wicking', 'quick-dry'],
    featured: true,
  },
  {
    name: 'Sleeveless Performance Tank',
    categorySlug: 'men-t-shirts-and-tanks',
    shortDescription: 'Cutoff-style tank for heavy lifting days',
    description:
      'A drop-armhole sleeveless tank designed for maximum range of motion during heavy lifts, with a soft-touch breathable fabric.',
    price: 2090,
    gender: 'Men',
    images: [IMG.mensSoccerActivewear],
    colors: ['Jet Black', 'Grey Melange', 'Olive Green'],
    sizes: ['S', 'M', 'L', 'XL'],
    tags: ['breathable'],
  },

  // ── Men · Joggers & Sweatpants ──
  {
    name: 'Tapered Fleece Joggers',
    categorySlug: 'men-joggers-and-sweatpants',
    shortDescription: 'Brushed fleece joggers with zip pockets',
    description:
      'Soft brushed-fleece joggers with a tapered leg, ribbed cuffs, and zip-secure side pockets — equally at home in the gym or on the street.',
    price: 4290,
    comparePrice: 4990,
    gender: 'Men',
    images: [IMG.blackJacketYellowCap, IMG.womensHoodie],
    colors: ['Charcoal', 'Jet Black', 'Navy Blue', 'Beige'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tags: ['cotton-blend'],
    featured: true,
  },

  // ── Men · Compression Wear ──
  {
    name: 'Long Sleeve Compression Top',
    categorySlug: 'men-compression-wear',
    shortDescription: 'Base-layer compression top',
    description:
      'A second-skin compression base layer that supports muscles and regulates temperature — wear alone or layered under a jersey.',
    price: 3490,
    gender: 'Men',
    images: [IMG.mensDarkRoomActivewear],
    colors: ['Jet Black', 'Navy Blue'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tags: ['compression', 'moisture-wicking'],
  },

  // ── Unisex · Hoodies & Jackets ──
  {
    name: 'Oversized Fleece Hoodie',
    categorySlug: 'unisex-hoodies-and-jackets',
    shortDescription: 'Heavyweight oversized fleece hoodie',
    description:
      'A heavyweight, brushed-fleece hoodie with an oversized silhouette, kangaroo pocket, and adjustable drawstring hood — a Deraigo signature piece.',
    price: 5490,
    comparePrice: 6290,
    gender: 'Unisex',
    images: [IMG.womensHoodie, IMG.blackJacketYellowCap],
    colors: ['Jet Black', 'Charcoal', 'Beige', 'Grey Melange'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tags: ['cotton-blend'],
    featured: true,
  },
  {
    name: 'Lightweight Windbreaker Jacket',
    categorySlug: 'unisex-hoodies-and-jackets',
    shortDescription: 'Packable windbreaker for outdoor training',
    description:
      'A packable, water-resistant windbreaker with zip pockets and a drawstring hem — built for early-morning runs and unpredictable weather.',
    price: 4790,
    gender: 'Unisex',
    images: [IMG.blackJacketYellowCap],
    colors: ['Jet Black', 'Navy Blue', 'Mustard'],
    sizes: ['S', 'M', 'L', 'XL'],
    tags: ['quick-dry'],
  },

  // ── Unisex · Socks ──
  {
    name: 'Cushioned Crew Socks (3-Pack)',
    categorySlug: 'unisex-socks',
    shortDescription: 'Terry-cushioned training crew socks',
    description:
      'Terry-cushioned crew socks with arch support and a breathable mesh zone — sold as a 3-pack in core colorways.',
    price: 1590,
    gender: 'Unisex',
    images: [IMG.drawstringPouchBag],
    colors: ['Jet Black', 'Pure White', 'Grey Melange'],
    sizes: ['S (UK 3-6)', 'M (UK 7-9)', 'L (UK 10-12)'],
    tags: ['cotton-blend', 'breathable'],
  },
  {
    name: 'No-Show Ankle Socks (5-Pack)',
    categorySlug: 'unisex-socks',
    shortDescription: 'Low-cut ankle socks, pack of 5',
    description:
      'Invisible low-cut ankle socks with a silicone heel grip so they stay put through every set and sprint. Sold as a 5-pack.',
    price: 1990,
    gender: 'Unisex',
    images: [IMG.drawstringPouchBag],
    colors: ['Jet Black', 'Pure White'],
    sizes: ['S (UK 3-6)', 'M (UK 7-9)', 'L (UK 10-12)'],
    tags: ['cotton-blend'],
  },

  // ── Unisex · Gym Accessories ──
  {
    name: 'Drawstring Gym Bag',
    categorySlug: 'unisex-gym-accessories',
    shortDescription: 'Water-resistant drawstring gym sack',
    description:
      'A lightweight, water-resistant drawstring bag with a dedicated shoe compartment — grab-and-go for the gym, pool, or weekend trip.',
    price: 1490,
    gender: 'Unisex',
    images: [IMG.drawstringPouchBag],
    colors: ['Jet Black', 'Grey Melange'],
    sizes: [],
    tags: [],
  },
];

export async function seedProducts(prisma: PrismaClient): Promise<void> {
  const existingCount = await prisma.product.count();
  if (existingCount >= PRODUCTS.length) {
    logger.log(
      `Products already seeded (${existingCount} present) — skipping.`,
    );
    return;
  }

  const brand = await prisma.brand.findUniqueOrThrow({
    where: { name: 'Deraigo' },
  });
  const defaultWarehouse = await prisma.warehouse.findFirstOrThrow({
    where: { isDefault: true },
  });
  const secondWarehouse = await prisma.warehouse.findFirst({
    where: { isDefault: false },
  });

  const allColors = await prisma.color.findMany();
  const colorByName = new Map(allColors.map((c) => [c.name, c]));
  const allSizes = await prisma.size.findMany();
  const sizeByName = new Map(allSizes.map((s) => [s.name, s]));
  const allTags = await prisma.tag.findMany();
  const tagBySlug = new Map(allTags.map((t) => [t.slug, t]));

  let seeded = 0;

  for (const def of PRODUCTS) {
    const category = await prisma.category.findUnique({
      where: { slug: def.categorySlug },
    });
    if (!category) {
      logger.warn(
        `Category not found for slug "${def.categorySlug}" — skipping "${def.name}".`,
      );
      continue;
    }

    const slug = slugify(def.name);
    const existing = await prisma.product.findUnique({ where: { slug } });
    if (existing) continue;

    const skuBase = slug.toUpperCase().replace(/-/g, '').slice(0, 10);
    const thumbnail = unsplash(def.images[0], 900, 1125);
    const galleryUrls = def.images.map((id) => unsplash(id, 1400, 1750));

    const hasVariants = def.colors.length > 0 || def.sizes.length > 0;
    const baseStock = 50;

    const product = await prisma.product.create({
      data: {
        name: def.name,
        slug,
        sku: hasVariants ? undefined : `DRG-${skuBase}`,
        shortDescription: def.shortDescription,
        description: def.description,
        categoryId: category.id,
        brandId: brand.id,
        tags: def.tags,
        gender: def.gender,
        price: def.price,
        comparePrice: def.comparePrice ?? null,
        costPrice: Math.round(def.price * 0.45),
        stock: hasVariants ? 0 : baseStock,
        thumbnail,
        images: galleryUrls,
        status: ProductStatus.ACTIVE,
        featured: !!def.featured,
        seoTitle: `${def.name} | Deraigo`,
        seoDescription: def.shortDescription,
      },
    });

    // ProductImage rows (ordered gallery, alt text)
    for (const [i, url] of galleryUrls.entries()) {
      await prisma.productImage.create({
        data: {
          productId: product.id,
          url,
          altText: `${def.name} — image ${i + 1}`,
          sortOrder: i,
        },
      });
    }

    // Tag relations (m-n)
    if (def.tags.length) {
      await prisma.product.update({
        where: { id: product.id },
        data: {
          tagRelations: {
            connect: def.tags
              .map((t) => tagBySlug.get(slugify(t)))
              .filter((t): t is NonNullable<typeof t> => !!t)
              .map((t) => ({ id: t.id })),
          },
        },
      });
    }

    if (hasVariants) {
      const colorList = def.colors.length ? def.colors : [null];
      const sizeList = def.sizes.length ? def.sizes : [null];
      let totalStock = 0;

      for (const colorName of colorList) {
        for (const sizeName of sizeList) {
          const color = colorName ? colorByName.get(colorName) : null;
          const size = sizeName ? sizeByName.get(sizeName) : null;
          const variantSku = `DRG-${skuBase}-${(color?.name ?? 'STD').slice(0, 3).toUpperCase()}-${(
            size?.name ?? 'OS'
          )
            .replace(/[^A-Z0-9]/gi, '')
            .slice(0, 4)
            .toUpperCase()}`;
          const stock = Math.floor(Math.random() * 30) + 10;
          totalStock += stock;

          const variant = await prisma.productVariant.create({
            data: {
              productId: product.id,
              sku: variantSku,
              sizeId: size?.id ?? null,
              colorId: color?.id ?? null,
              sizeName: size?.name ?? null,
              colorName: color?.name ?? null,
              price: null, // inherits Product.price
              stock,
              lowStockAt: 5,
              trackInventory: true,
            },
          });

          // Split stock across the two warehouses
          const primaryQty = Math.ceil(stock * 0.7);
          const secondaryQty = stock - primaryQty;

          await prisma.warehouseStock.create({
            data: {
              warehouseId: defaultWarehouse.id,
              variantId: variant.id,
              quantity: primaryQty,
              reserved: 0,
            },
          });

          if (secondWarehouse && secondaryQty > 0) {
            await prisma.warehouseStock.create({
              data: {
                warehouseId: secondWarehouse.id,
                variantId: variant.id,
                quantity: secondaryQty,
                reserved: 0,
              },
            });
          }

          await prisma.stockMovement.create({
            data: {
              variantId: variant.id,
              warehouseId: defaultWarehouse.id,
              type: StockMovementType.RESTOCK,
              quantity: primaryQty,
              balanceAfter: primaryQty,
              reason: 'Initial dev seed stock',
            },
          });
        }
      }

      await prisma.product.update({
        where: { id: product.id },
        data: { stock: totalStock },
      });
    }
    // Simple (non-variant) products have no ProductVariant row, so no
    // variant-level StockMovement is written — Product.stock (set above,
    // via baseStock) is authoritative for them.

    seeded++;
  }

  logger.log(
    `Seeded ${seeded} products (with variants, images, warehouse stock).`,
  );
}
