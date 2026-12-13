export type Category = 'earrings' | 'bracelets' | 'rings' | 'watches' | 'chains' | 'others';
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
  earrings: 'Earrings',
  bracelets: 'Bracelets',
  rings: 'Rings',
  watches: 'Watches',
  chains: 'Chains',
  others: 'Others',
};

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
  minimal: 'Minimal Jewellery',
  traditional: 'Traditional Jewellery',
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
const sty = (s: Style) => (p: Product) => p.style === s;
const col = (c: CollectionTag) => (p: Product) => p.collections.includes(c);

export const collections: Record<string, CollectionDef> = {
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
    title: 'Jewellery Under ₹499',
    desc: 'Affordable, everyday sparkle under ₹499.',
    filter: (p) => p.price <= 499,
  },
  'under-999': {
    title: 'Jewellery Under ₹999',
    desc: 'Handpicked premium designs under ₹999.',
    filter: (p) => p.price <= 999,
  },
  'under-2000': {
    title: 'Jewellery Under ₹2,000',
    desc: 'Luxury festive, gift-ready, and signature designs under ₹2,000.',
    filter: (p) => p.price <= 2000,
  },
  earrings: {
    title: 'Earrings',
    desc: 'From statement jhumkas to everyday studs and hoops.',
    filter: cat('earrings'),
  },
  bracelets: {
    title: 'Bracelets',
    desc: 'Tennis, charm, kada, and chain bracelets with a secure clasp.',
    filter: cat('bracelets'),
  },
  rings: {
    title: 'Rings',
    desc: 'Adjustable and precision-finished rings from delicate solitaires to bold bands.',
    filter: cat('rings'),
  },
  watches: {
    title: 'Watches',
    desc: 'Refined timepieces for women and men, finished with jewellery-grade detail.',
    filter: cat('watches'),
  },
  chains: {
    title: 'Chains',
    desc: 'Delicate pendants, layered chains, and bold Cuban links.',
    filter: cat('chains'),
  },
  others: {
    title: 'Others',
    desc: 'Hair accessories, brooches, anklets, and curated finishing touches.',
    filter: cat('others'),
  },
  'gold-plated': {
    title: 'Gold Plated',
    desc: 'Warm, glowing gold-plated pieces across every category with lasting shine.',
    filter: (p) => p.isGoldPlated,
  },
  women: {
    title: "Women's Jewellery",
    desc: 'Timeless elegance crafted for every occasion — from bridal kundan to everyday minimal.',
    filter: (p) => p.gender === 'women' || p.gender === 'unisex',
  },
  men: {
    title: "Men's Jewellery",
    desc: 'Bold chains, watches, signet rings, and bracelets crafted for the modern Indian man.',
    filter: (p) => p.gender === 'men' || p.gender === 'unisex',
  },
  'all-jewellery': {
    title: 'All Jewellery',
    desc: 'The complete VAISHN collection of premium skin-friendly Indian jewellery.',
    filter: () => true,
  },
  offers: {
    title: 'Offers',
    desc: 'Our best deals — 50% off or more on selected jewellery.',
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
    title: 'Minimal Jewellery',
    desc: 'Understated designs for effortless everyday style.',
    filter: sty('minimal'),
  },
  traditional: {
    title: 'Traditional Jewellery',
    desc: 'Temple and heritage designs rooted in Indian craft.',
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
  ['Earrings', '/collections/earrings'],
  ['Bracelets', '/collections/bracelets'],
  ['Rings', '/collections/rings'],
  ['Watches', '/collections/watches'],
  ['Chains', '/collections/chains'],
  ['Gold Plated', '/collections/gold-plated'],
  ['Others', '/collections/others'],
];

export const nav: NavItem[] = [
  {
    label: 'Special Collections',
    href: '/collections/new-arrivals',
    mega: {
      cols: [
        { title: 'Special Collections', links: specialCollectionLinks },
        { title: 'Edits', links: [['Best Sellers', '/collections/best-sellers'], ['Offers (50%+ Off)', '/collections/offers']] },
      ],
    },
  },
  {
    label: 'Shop by Category',
    href: '/collections/all-jewellery',
    mega: {
      cols: [
        { title: 'Categories', links: shopByCategoryLinks },
        { title: 'For Everyone', links: [["Women's", '/collections/women'], ["Men's", '/collections/men'], ['All Jewellery', '/collections/all-jewellery']] },
      ],
    },
  },
  { label: "Women's", href: '/collections/women' },
  { label: "Men's", href: '/collections/men' },
  { label: 'All Jewellery', href: '/collections/all-jewellery' },
  { label: 'Offers', href: '/collections/offers' },
];
