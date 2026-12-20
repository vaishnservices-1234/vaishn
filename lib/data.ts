export type Category = 'jewellery' | 'clothing' | 'footwear' | 'daily-essentials' | 'accessories';
export type Style = 'kundan' | 'pearl' | 'oxidised' | 'gold-plated' | 'american-diamond' | 'minimal' | 'traditional';
export type Tone = 'gold' | 'rose' | 'silver' | 'oxidised';
export type CollectionTag = 'party-wear' | 'daily-wear' | 'festive-collection';
export type Gender = 'women' | 'men' | 'unisex';

export interface Product {
  id: string;
  slug: string;
  sku?: string | null;
  name: string;
  category: Category;
  subCategory?: string | null;
  isGoldPlated: boolean;
  style: Style;
  material: string;
  colour: string;
  tone: Tone;
  price: number;
  mrp: number;
  rating: number;
  reviews: number;
  collections: CollectionTag[];
  bestseller: boolean;
  isNew: boolean;
  isActive: boolean;
  gender: Gender;
  stock: number;
  weightGrams: number;
  description: string;
  images: string[];
}

export const categoryLabel: Record<Category, string> = {
  jewellery: 'Jewellery',
  clothing: 'Clothing',
  footwear: 'Footwear',
  'daily-essentials': 'Daily Essentials',
  accessories: 'Accessories',
};

export const subCategoriesByCategory: Record<Category, { slug: string; label: string }[]> = {
  jewellery: [
    { slug: 'earrings', label: 'Earrings' },
    { slug: 'necklaces', label: 'Necklaces' },
    { slug: 'rings', label: 'Rings' },
    { slug: 'bracelets', label: 'Bracelets' },
    { slug: 'bangles', label: 'Bangles' },
    { slug: 'anklets', label: 'Anklets' },
  ],
  clothing: [
    { slug: 'tops', label: 'Tops' },
    { slug: 't-shirts', label: 'T-Shirts' },
    { slug: 'shirts', label: 'Shirts' },
    { slug: 'jeans-and-pants', label: 'Jeans & Pants' },
    { slug: 'kurtis', label: 'Kurtis' },
    { slug: 'ethnic-wear', label: 'Ethnic Wear' },
    { slug: 'night-suits', label: 'Night Suits' },
    { slug: 'innerwear', label: 'Innerwear' },
    { slug: 'scarves-and-stoles', label: 'Scarves & Stoles' },
  ],
  footwear: [
    { slug: 'sneakers', label: 'Sneakers' },
    { slug: 'heels', label: 'Heels' },
    { slug: 'flats', label: 'Flats' },
    { slug: 'sandals', label: 'Sandals' },
    { slug: 'boots', label: 'Boots' },
    { slug: 'slippers', label: 'Slippers' },
  ],
  'daily-essentials': [],
  accessories: [
    { slug: 'watches', label: 'Watches' },
    { slug: 'sunglasses', label: 'Sunglasses' },
    { slug: 'caps-and-hats', label: 'Caps & Hats' },
    { slug: 'belts', label: 'Belts' },
  ],
};

export const subCategoryLabel: Record<string, string> = Object.values(subCategoriesByCategory)
  .flat()
  .reduce<Record<string, string>>((acc, item) => {
    acc[item.slug] = item.label;
    return acc;
  }, {});

export const collectionTagLabel: Record<CollectionTag, string> = {
  'party-wear': 'Party Wear',
  'daily-wear': 'Daily Wear',
  'festive-collection': 'Festive Collection',
};

export const genderLabel: Record<Gender, string> = {
  women: "Women's",
  men: "Men's",
  unisex: 'Unisex',
};

export const styleLabel: Record<Style, string> = {
  kundan: 'Kundan',
  pearl: 'Pearl',
  oxidised: 'Oxidised',
  'gold-plated': 'Gold Plated',
  'american-diamond': 'American Diamond',
  minimal: 'Minimal',
  traditional: 'Traditional',
};

export const toneLabel: Record<Tone, string> = {
  gold: 'Antique Gold',
  rose: 'Rose Gold',
  silver: 'Silver',
  oxidised: 'Oxidised',
};

export const discountPct = (p: { price: number; mrp: number }) =>
  p.mrp > 0 ? Math.max(0, Math.round(((p.mrp - p.price) / p.mrp) * 100)) : 0;

export const formatPrice = (n: number) => '₹' + Math.round(n).toLocaleString('en-IN');

export interface CollectionDef {
  title: string;
  desc: string;
  filter: (p: Product) => boolean;
}

const cat = (c: Category) => (p: Product) => p.category === c;
const sub = (s: string) => (p: Product) => p.subCategory === s;
const sty = (s: Style) => (p: Product) => p.style === s;
const col = (c: CollectionTag) => (p: Product) => p.collections.includes(c);

const subCategoryCollections: Record<string, CollectionDef> = Object.entries(subCategoriesByCategory).reduce<
  Record<string, CollectionDef>
>((acc, [catKey, items]) => {
  const parentLabel = categoryLabel[catKey as Category];
  for (const item of items) {
    acc[item.slug] = {
      title: item.label,
      desc: `Curated ${item.label.toLowerCase()} from the VAISHN ${parentLabel.toLowerCase()} collection.`,
      filter: sub(item.slug),
    };
  }
  return acc;
}, {});

export const collections: Record<string, CollectionDef> = {
  // 5 Main Categories
  jewellery: {
    title: 'Jewellery',
    desc: 'Earrings, necklaces, rings, bracelets, bangles, and anklets crafted for skin-friendly elegance.',
    filter: cat('jewellery'),
  },
  clothing: {
    title: 'Clothing',
    desc: 'Tops, t-shirts, shirts, jeans, kurtis, ethnic wear, night suits, innerwear, and scarves.',
    filter: cat('clothing'),
  },
  footwear: {
    title: 'Footwear',
    desc: 'Sneakers, heels, flats, sandals, boots, and slippers designed for all-day comfort.',
    filter: cat('footwear'),
  },
  'daily-essentials': {
    title: 'Daily Essentials',
    desc: 'Thoughtful everyday essentials curated for effortless routines.',
    filter: cat('daily-essentials'),
  },
  accessories: {
    title: 'Accessories',
    desc: 'Watches, sunglasses, caps & hats, and belts to complete every look.',
    filter: cat('accessories'),
  },

  // Subcategories
  ...subCategoryCollections,

  // Special Collections & Edits
  'new-arrivals': {
    title: 'New Arrivals',
    desc: 'Fresh from the atelier — the latest additions to the VAISHN collection.',
    filter: (p) => p.isNew,
  },
  'best-sellers': {
    title: 'Best Sellers',
    desc: 'The pieces our customers love most, again and again.',
    filter: (p) => p.bestseller,
  },
  'party-wear': {
    title: 'Party Wear',
    desc: 'Statement, luminous pieces crafted for evenings, cocktails, and celebrations.',
    filter: col('party-wear'),
  },
  'daily-wear': {
    title: 'Daily Wear',
    desc: 'Light, skin-friendly pieces designed to be worn effortlessly every day.',
    filter: col('daily-wear'),
  },
  'festive-collection': {
    title: 'Festive Collection',
    desc: 'Rich kundan, pearl, and heritage finishes to light up your celebrations.',
    filter: col('festive-collection'),
  },
  'under-499': {
    title: 'Under ₹499',
    desc: 'Affordable everyday picks under ₹499.',
    filter: (p) => p.price <= 499,
  },
  'under-999': {
    title: 'Under ₹999',
    desc: 'Handpicked premium designs under ₹999.',
    filter: (p) => p.price <= 999,
  },
  'under-2000': {
    title: 'Under ₹2,000',
    desc: 'Luxury festive, gift-ready, and signature designs under ₹2,000.',
    filter: (p) => p.price <= 2000,
  },
  'gold-plated': {
    title: 'Gold Plated',
    desc: 'Warm, glowing gold-plated pieces with lasting shine.',
    filter: (p) => p.isGoldPlated,
  },
  women: {
    title: "Women's Collection",
    desc: 'Timeless elegance crafted for every occasion.',
    filter: (p) => p.gender === 'women' || p.gender === 'unisex',
  },
  men: {
    title: "Men's Collection",
    desc: 'Bold styles crafted for the modern Indian man.',
    filter: (p) => p.gender === 'men' || p.gender === 'unisex',
  },
  'all-jewellery': {
    title: 'All Products',
    desc: 'The complete VAISHN collection across jewellery, clothing, footwear, daily essentials, and accessories.',
    filter: () => true,
  },
  offers: {
    title: 'Offers',
    desc: 'Our best deals — 50% off or more on selected styles.',
    filter: (p) => discountPct(p) >= 50,
  },
  kundan: {
    title: 'Kundan Jewellery',
    desc: 'Regal kundan-style pieces with a jewel-box colour palette.',
    filter: sty('kundan'),
  },
  pearl: {
    title: 'Pearl Jewellery',
    desc: 'Timeless pearls for a soft, luminous look.',
    filter: sty('pearl'),
  },
  oxidised: {
    title: 'Oxidised Jewellery',
    desc: 'Earthy oxidised finishes with bohemian soul.',
    filter: sty('oxidised'),
  },
  'american-diamond': {
    title: 'American Diamond Jewellery',
    desc: 'Dazzling AD pieces with brilliant sparkle.',
    filter: sty('american-diamond'),
  },
  minimal: {
    title: 'Minimal Collection',
    desc: 'Understated designs for effortless everyday style.',
    filter: sty('minimal'),
  },
  traditional: {
    title: 'Traditional Collection',
    desc: 'Heritage designs rooted in Indian craft.',
    filter: sty('traditional'),
  },
};

type NavLink = [string, string];
export interface NavItem {
  label: string;
  href: string;
  mega?: { cols: { title: string; links: NavLink[] }[] };
}

export const specialCollectionLinks: NavLink[] = [
  ['New Arrivals', '/collections/new-arrivals'],
  ['Party Wear', '/collections/party-wear'],
  ['Daily Wear', '/collections/daily-wear'],
  ['Festive Collection', '/collections/festive-collection'],
  ['Under ₹499', '/collections/under-499'],
  ['Under ₹999', '/collections/under-999'],
  ['Under ₹2,000', '/collections/under-2000'],
];

export const shopByCategoryLinks: NavLink[] = [
  ['Jewellery', '/collections/jewellery'],
  ['Clothing', '/collections/clothing'],
  ['Footwear', '/collections/footwear'],
  ['Daily Essentials', '/collections/daily-essentials'],
  ['Accessories', '/collections/accessories'],
];

export const nav: NavItem[] = [
  { label: 'Jewellery', href: '/collections/jewellery' },
  { label: 'Clothing', href: '/collections/clothing' },
  { label: 'Footwear', href: '/collections/footwear' },
  { label: 'Daily Essentials', href: '/collections/daily-essentials' },
  { label: 'Accessories', href: '/collections/accessories' },
];
