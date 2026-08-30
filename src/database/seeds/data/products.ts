import { IMG } from './constants';

export interface ProductDef {
  name: string;
  categorySlug: string;
  shortDescription: string;
  description: string;
  price: number;
  comparePrice?: number;
  gender: 'Women' | 'Men' | 'Unisex';
  images: string[];
  colors: string[];
  sizes: string[];
  tags: string[];
  featured?: boolean;
}

export const PRODUCTS: ProductDef[] = [
  {
    name: 'Seamless Racerback Sports Bra',
    categorySlug: 'women-sports-bras',
    shortDescription: 'Medium-impact seamless racerback for everyday training',
    description:
      'Our best-selling seamless racerback sports bra offers medium-impact support with a soft, breathable knit.',
    price: 2490,
    comparePrice: 2990,
    gender: 'Women',
    images: [
      IMG.womensBlackSportsBra,
      IMG.womensGreenSportsBra,
      IMG.womensOrangeSportsBra,
    ],
    colors: ['Jet Black', 'Olive Green', 'Blush Pink'],
    sizes: ['XS', 'S', 'M', 'L', 'XL'],
    tags: ['seamless', 'padded', 'breathable'],
    featured: true,
  },
  {
    name: 'High-Waist Seamless Leggings',
    categorySlug: 'women-leggings-and-tights',
    shortDescription: 'Sculpting high-waist leggings with zero-dig waistband',
    description:
      'High-waist seamless leggings for squats, yoga, and all-day wear.',
    price: 3490,
    comparePrice: 3990,
    gender: 'Women',
    images: [
      IMG.womensBlueLeggings,
      IMG.womensPinkSportsBraLeggings,
      IMG.womensSportsBraLeggingsYoga,
    ],
    colors: ['Jet Black', 'Navy Blue', 'Blush Pink'],
    sizes: ['XS', 'S', 'M', 'L', 'XL', 'XXL'],
    tags: ['high-waist', 'seamless', 'compression'],
    featured: true,
  },
  {
    name: 'Everyday Cotton Boxer Briefs (3-Pack)',
    categorySlug: 'men-boxers-and-briefs',
    shortDescription: 'Soft cotton-blend boxer briefs for daily comfort',
    description: 'Breathable cotton-blend boxer briefs. Pack of 3.',
    price: 1990,
    gender: 'Men',
    images: [IMG.mensDarkRoomActivewear],
    colors: ['Jet Black', 'Grey Melange', 'Navy Blue'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tags: ['cotton-blend', 'breathable'],
  },
  {
    name: 'Performance Gym Shorts',
    categorySlug: 'men-gym-shorts',
    shortDescription: 'Lightweight 7" gym shorts with zip pocket',
    description: 'Quick-dry performance shorts with built-in liner.',
    price: 2790,
    comparePrice: 3290,
    gender: 'Men',
    images: [IMG.mensSoccerActivewear],
    colors: ['Jet Black', 'Charcoal', 'Olive Green'],
    sizes: ['S', 'M', 'L', 'XL'],
    tags: ['quick-dry', 'moisture-wicking'],
    featured: true,
  },
  {
    name: 'Oversized Training Hoodie',
    categorySlug: 'unisex-hoodies-and-jackets',
    shortDescription: 'Relaxed-fit fleece hoodie for warm-ups',
    description: 'Soft brushed fleece with kangaroo pocket.',
    price: 4490,
    gender: 'Unisex',
    images: [IMG.womensHoodie, IMG.blackJacketYellowCap],
    colors: ['Jet Black', 'Grey Melange', 'Pure White'],
    sizes: ['S', 'M', 'L', 'XL', 'XXL'],
    tags: ['cotton-blend'],
  },
  {
    name: 'Crew Training Socks (3-Pack)',
    categorySlug: 'unisex-socks',
    shortDescription: 'Cushioned crew socks with arch support',
    description: 'Moisture-wicking crew socks with reinforced heel/toe.',
    price: 990,
    gender: 'Unisex',
    images: [IMG.drawstringPouchBag],
    colors: ['Jet Black', 'Pure White', 'Grey Melange'],
    sizes: ['S (UK 3-6)', 'M (UK 7-9)', 'L (UK 10-12)'],
    tags: ['moisture-wicking'],
  },
  {
    name: 'Padded Sports Bra – Cap Style',
    categorySlug: 'women-sports-bras',
    shortDescription: 'Light-support padded bra for studio days',
    description: 'Soft padded cups and wide straps.',
    price: 2290,
    comparePrice: 2690,
    gender: 'Women',
    images: [IMG.womensCapSportsBra, IMG.womensWhiteSportsBraPurpleLeggings],
    colors: ['Pure White', 'Blush Pink', 'Jet Black'],
    sizes: ['XS', 'S', 'M', 'L'],
    tags: ['padded', 'breathable'],
    featured: true,
  },
  {
    name: 'Compression Training Tank',
    categorySlug: 'men-t-shirts-and-tanks',
    shortDescription: 'Body-mapped compression tank',
    description: 'Moisture-wicking compression fabric with mesh panels.',
    price: 2190,
    gender: 'Men',
    images: [IMG.adidasStyleShirt, IMG.mensSoccerActivewear],
    colors: ['Jet Black', 'Navy Blue', 'Charcoal'],
    sizes: ['S', 'M', 'L', 'XL'],
    tags: ['compression', 'moisture-wicking'],
  },
];
