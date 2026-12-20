'use client';
import Link from 'next/link';
import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Gem, RefreshCcw, ShieldCheck, Truck, ArrowRight, Plus, Sparkles } from 'lucide-react';
import { discountPct, formatPrice, styleLabel, Style, Category, Tone, Product } from '@/lib/data';
import { useCatalog } from '@/lib/catalog-context';
import { useStore } from '@/lib/store';
import ProductArt from './ProductArt';
import ProductImage from './ProductImage';
import Reveal from './Reveal';

export function SectionHead({ title, sub, href, cta = 'View All' }: { title: string; sub?: string; href?: string; cta?: string }) {
  return (
    <Reveal className="mb-8 flex items-end justify-between gap-4 md:mb-10">
      <div>
        <h2 className="section-title">{title}</h2>
        {sub && <p className="mt-1.5 max-w-xl text-sm text-charcoal/65 md:text-base">{sub}</p>}
      </div>
      {href && (
        <Link href={href} className="group flex shrink-0 items-center gap-1.5 border-b border-burgundy pb-0.5 text-sm font-semibold text-burgundy">
          {cta} <ArrowRight size={15} className="transition group-hover:translate-x-1" />
        </Link>
      )}
    </Reveal>
  );
}

const benefits = [
  [Gem, 'Premium Quality', 'Skin-friendly, tarnish-resistant finish'],
  [ShieldCheck, 'Secure Payment', '100% protected checkout'],
  [RefreshCcw, 'Easy Returns', '48-hour hassle-free returns'],
  [Truck, 'Reliable Delivery', 'Tracked shipping across India'],
] as const;

export function Benefits() {
  return (
    <section className="hidden md:block border-b border-gold/20 bg-white">
      <div className="container-x grid grid-cols-2 gap-y-6 py-7 md:grid-cols-4">
        {benefits.map(([Icon, t, d], i) => (
          <motion.div
            key={t}
            initial={{ opacity: 0, y: 14 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: i * 0.1 }}
            className="flex items-center justify-center gap-3 px-2 text-left"
          >
            <Icon size={30} strokeWidth={1.3} className="shrink-0 text-gold-dark" />
            <div>
              <p className="text-[13px] font-bold text-burgundy md:text-sm">{t}</p>
              <p className="hidden text-xs text-charcoal/60 sm:block">{d}</p>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

const showcaseCategories: {
  slug: string;
  label: string;
  sub: string;
  art: [string, Style, Tone];
  image?: string;
}[] = [
  { slug: 'jewellery', label: 'Jewellery', sub: 'Earrings, Rings & More', art: ['earrings', 'kundan', 'gold'], image: '/Necklace.jpg' },
  { slug: 'clothing', label: 'Clothing', sub: 'Tops, Kurtis & Ethnic', art: ['clothing', 'minimal', 'rose'] },
  { slug: 'footwear', label: 'Footwear', sub: 'Heels, Sneakers & Flats', art: ['footwear', 'gold-plated', 'gold'] },
  { slug: 'daily-essentials', label: 'Daily Essentials', sub: 'Everyday Picks', art: ['daily-essentials', 'minimal', 'gold'] },
  { slug: 'accessories', label: 'Accessories', sub: 'Watches, Shades & Belts', art: ['watches', 'gold-plated', 'gold'], image: '/bracelet.jpg' },
];

const quickSubChips: [string, string][] = [
  ['Earrings', '/collections/earrings'],
  ['Necklaces', '/collections/necklaces'],
  ['Tops', '/collections/tops'],
  ['Kurtis', '/collections/kurtis'],
  ['Sneakers', '/collections/sneakers'],
  ['Heels', '/collections/heels'],
  ['Watches', '/collections/watches'],
  ['Sunglasses', '/collections/sunglasses'],
];

export function CategoryShowcase() {
  return (
    <section className="md:hidden container-x pt-8 pb-2 sm:pt-12">
      <div className="mb-5 flex items-end justify-between gap-4 md:mb-8">
        <div>
          <p className="text-[10px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-gold-dark">
            Curated For You
          </p>
          <h2 className="section-title mt-0.5">Shop by Category</h2>
        </div>
        <Link
          href="/collections/all-jewellery"
          className="group flex shrink-0 items-center gap-1 border-b border-burgundy pb-0.5 text-xs sm:text-sm font-semibold text-burgundy"
        >
          View All <ArrowRight size={14} className="transition group-hover:translate-x-1" />
        </Link>
      </div>

      {/* 5 Main Categories — visible at a glance on mobile & desktop with spring animations */}
      <div className="grid grid-cols-3 gap-3 sm:grid-cols-5 sm:gap-5">
        {showcaseCategories.map((c, i) => (
          <motion.div
            key={c.slug}
            initial={{ opacity: 0, y: 18, scale: 0.94 }}
            whileInView={{ opacity: 1, y: 0, scale: 1 }}
            viewport={{ once: true, margin: '-20px' }}
            transition={{ type: 'spring', stiffness: 260, damping: 20, delay: i * 0.06 }}
            whileTap={{ scale: 0.94 }}
          >
            <Link
              href={`/collections/${c.slug}`}
              className="group flex flex-col items-center text-center"
            >
              <div className="relative h-24 w-24 sm:h-28 sm:w-28 md:h-32 md:w-32 rounded-full p-[3px] bg-gradient-to-tr from-gold-dark via-gold-light to-burgundy shadow-md transition-transform duration-500 group-hover:scale-105 group-hover:shadow-xl">
                <div className="h-full w-full overflow-hidden rounded-full bg-[#FAF6F0] p-1">
                  <div className="h-full w-full overflow-hidden rounded-full bg-ivory-deep">
                    {c.image ? (
                      /* eslint-disable-next-line @next/next/no-img-element */
                      <img
                        src={c.image}
                        alt={c.label}
                        className="h-full w-full object-cover transition duration-700 group-hover:scale-110"
                      />
                    ) : (
                      <div className="h-full w-full transition duration-700 group-hover:scale-110">
                        <ProductArt category={c.art[0]} style={c.art[1]} tone={c.art[2]} view={2} bare />
                      </div>
                    )}
                  </div>
                </div>
              </div>
              <span className="mt-2.5 font-display text-sm sm:text-base md:text-lg font-semibold text-burgundy leading-tight group-hover:text-gold-dark transition-colors">
                {c.label}
              </span>
              <span className="hidden sm:block mt-0.5 text-[11px] text-charcoal/60">
                {c.sub}
              </span>
            </Link>
          </motion.div>
        ))}
      </div>

      {/* Quick Subcategory Pills */}
      <div className="no-scrollbar -mx-4 mt-5 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0">
        {quickSubChips.map(([label, href], i) => (
          <motion.div
            key={href}
            initial={{ opacity: 0, y: 8 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ delay: 0.15 + i * 0.03 }}
            whileTap={{ scale: 0.94 }}
            className="shrink-0"
          >
            <Link
              href={href}
              className="inline-flex items-center rounded-full border border-gold/35 bg-white px-3.5 py-1.5 text-xs font-medium text-charcoal shadow-sm transition hover:border-burgundy hover:bg-burgundy hover:text-white"
            >
              {label}
            </Link>
          </motion.div>
        ))}
      </div>
    </section>
  );
}

const cats: { slug: string; label: string; art: [string, Style, Tone]; bg: string; image?: string }[] = [
  { slug: 'jewellery', label: 'Jewellery', art: ['earrings', 'kundan', 'gold'], bg: '#EADCCB', image: '/Necklace.jpg' },
  { slug: 'clothing', label: 'Clothing', art: ['clothing', 'minimal', 'rose'], bg: '#F0E4D4' },
  { slug: 'footwear', label: 'Footwear', art: ['footwear', 'gold-plated', 'gold'], bg: '#E8D9C6' },
  { slug: 'daily-essentials', label: 'Daily Essentials', art: ['daily-essentials', 'minimal', 'gold'], bg: '#F0E4D4' },
  { slug: 'accessories', label: 'Accessories', art: ['watches', 'gold-plated', 'gold'], bg: '#EADCCB', image: '/bracelet.jpg' },
];

const audienceSections = [
  {
    slug: 'women',
    label: "Women's Jewellery",
    sub: 'Kundan, pearls, diamond & everyday grace',
    image: '/Necklace.jpg',
    bg: 'linear-gradient(135deg,#3E1624,#7A3348)',
  },
  {
    slug: 'men',
    label: "Men's Jewellery",
    sub: 'Watches, Cuban chains, signet rings & kadas',
    image: '/bracelet.jpg',
    bg: 'linear-gradient(135deg,#1D1B1A,#4A3B31)',
  },
];

export function CategoryGrid() {
  return (
    <section className="container-x pt-16 md:pt-24">
      <SectionHead title="Shop by Category" sub="Explore our Women's and Men's edits, or browse by jewellery type." />
      <div className="mb-5 grid gap-4 md:grid-cols-2 md:gap-5">
        {audienceSections.map((s, i) => (
          <Reveal key={s.slug} delay={i * 0.08}>
            <Link
              href={`/collections/${s.slug}`}
              className="group relative flex h-48 items-end overflow-hidden rounded-md p-6 text-white sm:h-56 md:h-64"
              style={{ background: s.bg }}
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={s.image}
                alt={s.label}
                className="absolute inset-0 h-full w-full object-cover opacity-55 transition duration-700 group-hover:scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-charcoal/85 via-charcoal/35 to-transparent" />
              <div className="absolute inset-3 border border-white/25 transition-all duration-500 group-hover:inset-4" />
              <div className="relative">
                <p className="text-xs uppercase tracking-[0.2em] text-gold-light">Collection</p>
                <h3 className="mt-1 font-display text-3xl font-semibold md:text-4xl">{s.label}</h3>
                <p className="mt-1 text-xs text-white/80 sm:text-sm">{s.sub}</p>
                <span className="mt-3 inline-flex items-center gap-1.5 border-b border-white/70 pb-0.5 text-xs font-semibold uppercase tracking-wider">
                  Shop Now <ArrowRight size={13} className="transition group-hover:translate-x-1" />
                </span>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-4 lg:grid-cols-7">
        {cats.map((c, i) => (
          <Reveal key={c.slug} delay={i * 0.05}>
            <Link href={`/collections/${c.slug}`} className="group relative block aspect-[3/4] overflow-hidden rounded-md" style={{ background: c.bg }}>
              <div className="h-full w-full transition duration-700 group-hover:scale-110">
                {c.image ? (
                  /* eslint-disable-next-line @next/next/no-img-element */
                  <img src={c.image} alt={c.label} className="h-full w-full object-cover" />
                ) : (
                  <ProductArt category={c.art[0]} style={c.art[1]} tone={c.art[2]} bare className="p-2" />
                )}
              </div>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-burgundy-dark/90 via-burgundy-dark/40 to-transparent px-3 pb-3 pt-12 text-center">
                <span className="font-display text-lg md:text-xl font-semibold text-white tracking-wide">{c.label}</span>
              </div>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

const specialTiles: (
  | { kind: 'art'; slug: string; label: string; sub: string; bg: string; art: [string, Style, Tone] }
  | { kind: 'price'; slug: string; priceLabel: string; sub: string; bg: string }
)[] = [
  { kind: 'art', slug: 'new-arrivals', label: 'New Arrivals', sub: 'Fresh from the atelier', bg: 'linear-gradient(155deg,#3E1624,#6E2B3E)', art: ['earrings', 'pearl', 'gold'] },
  { kind: 'art', slug: 'party-wear', label: 'Party Wear', sub: 'Made to sparkle', bg: 'linear-gradient(155deg,#24211F,#4A3B31)', art: ['necklaces', 'american-diamond', 'silver'] },
  { kind: 'art', slug: 'daily-wear', label: 'Daily Wear', sub: 'Featherlight comfort', bg: 'linear-gradient(155deg,#7A5D2E,#B89558)', art: ['bracelets', 'minimal', 'rose'] },
  { kind: 'art', slug: 'festive-collection', label: 'Festive Collection', sub: 'Celebrate in heritage', bg: 'linear-gradient(155deg,#5A2536,#8C3F56)', art: ['rings', 'kundan', 'gold'] },
  { kind: 'price', slug: 'under-499', priceLabel: 'Under ₹499', sub: 'Everyday essentials', bg: 'linear-gradient(155deg,#5A2536,#3E1624)' },
  { kind: 'price', slug: 'under-999', priceLabel: 'Under ₹999', sub: 'Bestselling picks', bg: 'linear-gradient(155deg,#8F6F38,#B89558)' },
  { kind: 'price', slug: 'under-2000', priceLabel: 'Under ₹2000', sub: 'Luxury & gifting', bg: 'linear-gradient(155deg,#431926,#722F43)' },
];

export function SpecialCollections() {
  return (
    <section className="container-x pt-16 md:pt-20">
      <SectionHead title="Special Collections" sub="Curated edits by mood, occasion, and budget." href="/collections/all-jewellery" />
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 md:gap-4 lg:grid-cols-7">
        {specialTiles.map((tile, i) => (
          <Reveal key={tile.slug} delay={i * 0.05}>
            <Link
              href={`/collections/${tile.slug}`}
              className="group relative flex aspect-[3/4] flex-col justify-end overflow-hidden rounded-md p-4 text-white shadow-sm"
              style={{ background: tile.bg }}
            >
              <div className="absolute inset-2 border border-white/25 transition-all duration-500 group-hover:inset-3" />
              {tile.kind === 'art' ? (
                <>
                  <div className="absolute inset-x-3 top-2 h-[62%] opacity-90 transition duration-700 group-hover:scale-110">
                    <ProductArt category={tile.art[0]} style={tile.art[1]} tone={tile.art[2]} bare />
                  </div>
                  <div className="relative z-10 text-center">
                    <p className="text-[10px] uppercase tracking-[0.16em] text-gold-light">{tile.sub}</p>
                    <h3 className="mt-0.5 font-display text-lg md:text-xl font-semibold leading-tight">{tile.label}</h3>
                  </div>
                </>
              ) : (
                <div className="relative z-10 flex h-full flex-col items-center justify-center text-center">
                  <Sparkles size={18} className="mb-2 text-gold-light opacity-85" />
                  <p className="font-display text-2xl font-semibold leading-none tracking-tight text-white sm:text-3xl md:text-[32px]">
                    {tile.priceLabel}
                  </p>
                  <p className="mt-2 text-[11px] uppercase tracking-[0.16em] text-white/80">{tile.sub}</p>
                  <span className="mt-3 inline-flex items-center gap-1 border-b border-white/60 pb-0.5 text-[11px] font-semibold">
                    Shop <ArrowRight size={11} className="transition group-hover:translate-x-1" />
                  </span>
                </div>
              )}
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

const styles: { slug: Style; art: [string, Tone] }[] = [
  { slug: 'kundan', art: ['necklaces', 'gold'] },
  { slug: 'pearl', art: ['earrings', 'gold'] },
  { slug: 'oxidised', art: ['bracelets', 'oxidised'] },
  { slug: 'gold-plated', art: ['bracelets', 'gold'] },
  { slug: 'american-diamond', art: ['rings', 'silver'] },
  { slug: 'minimal', art: ['necklaces', 'rose'] },
  { slug: 'traditional', art: ['daily-essentials', 'gold'] },
];

export function StyleStrip() {
  return (
    <section className="hidden md:block container-x pt-16 md:pt-24">
      <SectionHead title="Shop by Style" />
      <div className="no-scrollbar -mx-4 flex gap-5 overflow-x-auto px-4 pb-2 md:mx-0 md:justify-between md:gap-4 md:px-0">
        {styles.map((s, i) => (
          <Reveal key={s.slug} delay={i * 0.05} className="shrink-0">
            <Link href={`/collections/${s.slug}`} className="group flex w-28 flex-col items-center gap-3 md:w-36">
              <span className="relative block h-28 w-28 overflow-hidden rounded-full border-2 border-gold/50 p-1 transition duration-500 group-hover:border-burgundy group-hover:shadow-lg md:h-36 md:w-36">
                <span className="block h-full w-full overflow-hidden rounded-full bg-ivory-deep">
                  <span className="block h-full w-full transition duration-700 group-hover:scale-110">
                    <ProductArt category={s.art[0]} style={s.slug} tone={s.art[1]} view={2} />
                  </span>
                </span>
              </span>
              <span className="text-center text-[13px] font-semibold text-charcoal group-hover:text-burgundy">{styleLabel[s.slug]}</span>
            </Link>
          </Reveal>
        ))}
      </div>
    </section>
  );
}

const promos = [
  { t: 'Party Wear', sub: 'Made to sparkle', href: '/collections/party-wear', bg: 'linear-gradient(160deg,#24211F,#4A3B31)', art: ['bracelets', 'american-diamond', 'silver'] as [string, Style, Tone] },
  { t: 'Daily Wear', sub: 'Effortless skin-friendly grace', href: '/collections/daily-wear', bg: 'linear-gradient(160deg,#3E1624,#7A3348)', art: ['necklaces', 'minimal', 'gold'] as [string, Style, Tone] },
  { t: 'Festive Collection', sub: 'Celebrate in heritage gold', href: '/collections/festive-collection', bg: 'linear-gradient(160deg,#8F6F38,#D8BC85)', art: ['earrings', 'kundan', 'gold'] as [string, Style, Tone] },
];

export function PromoBanners() {
  return (
    <section className="container-x grid gap-4 pt-16 md:grid-cols-3 md:gap-5 md:pt-24">
      {promos.map((p, i) => (
        <Reveal key={p.t} delay={i * 0.12}>
          <Link href={p.href} className="group relative flex h-[380px] items-end overflow-hidden p-7 text-white md:h-[500px]" style={{ background: p.bg }}>
            <div className="absolute inset-x-6 top-4 h-[68%] transition duration-700 group-hover:scale-110 group-hover:-rotate-3">
              <ProductArt category={p.art[0]} style={p.art[1]} tone={p.art[2]} bare className="drop-shadow-2xl" />
            </div>
            <div className="absolute inset-3 border border-white/30 transition-all duration-500 group-hover:inset-5" />
            <div className="relative">
              <p className="text-sm text-white/80">{p.sub}</p>
              <p className="font-display text-4xl md:text-5xl font-semibold">{p.t}</p>
              <span className="mt-3 inline-flex items-center gap-1.5 border-b border-white/70 pb-0.5 text-sm font-semibold">
                Explore <ArrowRight size={14} className="transition group-hover:translate-x-1.5" />
              </span>
            </div>
          </Link>
        </Reveal>
      ))}
    </section>
  );
}

function pickLookProduct(products: Product[], subCategory: string, collection: 'festive-collection' | 'party-wear'): Product | undefined {
  return (
    products.find((p) => p.subCategory === subCategory && p.collections.includes(collection) && p.stock > 0) ??
    products.find((p) => p.subCategory === subCategory && p.stock > 0) ??
    products.find((p) => p.category === 'jewellery' && p.collections.includes(collection)) ??
    products.find((p) => p.category === 'jewellery')
  );
}

export function ShopTheLook() {
  const { products } = useCatalog();
  const { add } = useStore();
  const [active, setActive] = useState<string | null>(null);

  const bridalChain = pickLookProduct(products, 'necklaces', 'festive-collection');
  const bridalEarring = pickLookProduct(products, 'earrings', 'festive-collection');
  const partyChain = pickLookProduct(products, 'necklaces', 'party-wear');
  const partyEarring = pickLookProduct(products, 'earrings', 'party-wear');

  const looks = [
    {
      title: 'The Bridal Glow',
      sub: 'Regal kundan layered over a deep burgundy drape.',
      drape: '#5A2536',
      hair: '#1B1412',
      skin: '#D9A98A',
      neck: 'kundan' as const,
      hot: [
        bridalChain ? { product: bridalChain, x: 50, y: 61 } : null,
        bridalEarring ? { product: bridalEarring, x: 33, y: 37 } : null,
      ].filter((x): x is { product: Product; x: number; y: number } => Boolean(x)),
    },
    {
      title: 'Evening Sparkle',
      sub: 'Diamond-bright pieces over a classic black dress.',
      drape: '#24211F',
      hair: '#2A1B14',
      skin: '#E3B99B',
      neck: 'ad' as const,
      hot: [
        partyChain ? { product: partyChain, x: 50, y: 61 } : null,
        partyEarring ? { product: partyEarring, x: 33, y: 37 } : null,
      ].filter((x): x is { product: Product; x: number; y: number } => Boolean(x)),
    },
  ].filter((l) => l.hot.length > 0);

  if (looks.length === 0) return null;

  return (
    <section className="container-x pt-16 md:pt-24">
      <SectionHead title="Shop the Look" sub="Tap the glowing points to meet the pieces." />
      <div className="grid gap-5 md:grid-cols-2">
        {looks.map((l, i) => (
          <Reveal key={l.title} delay={i * 0.12}>
            <div className="relative aspect-[4/5] overflow-hidden bg-gradient-to-b from-[#EDDDC8] to-[#D9BF9F]" onClick={() => setActive(null)}>
              <svg viewBox="0 0 300 375" className="absolute inset-0 h-full w-full" aria-hidden="true">
                <path d="M110 150 C95 70 205 70 190 150 C195 200 105 200 110 150Z" fill={l.hair} transform="translate(0 -22) scale(1 1.15) translate(0 -14)" />
                <rect x="132" y="170" width="36" height="60" fill={l.skin} />
                <ellipse cx="150" cy="130" rx="38" ry="48" fill={l.skin} />
                <path d="M112 128 C112 70 188 70 188 128 C176 100 124 100 112 128Z" fill={l.hair} />
                <path d="M30 375 C40 270 100 225 150 232 C200 225 260 270 270 375Z" fill={l.drape} />
                <path d="M110 232 C130 262 170 262 190 232 L170 228 C160 244 140 244 130 228Z" fill={l.skin} />
                <path d="M118 228 C128 262 172 262 182 228" fill="none" stroke="#B89558" strokeWidth="2.5" opacity=".95" />
                {l.neck === 'kundan'
                  ? [0, 1, 2, 3, 4, 5, 6].map((k) => (
                      <circle
                        key={k}
                        cx={122 + k * 9.3}
                        cy={246 + Math.sin((k / 6) * Math.PI) * 14}
                        r="4.4"
                        fill={k % 2 ? '#2F9E78' : '#C2263F'}
                        stroke="#B89558"
                        strokeWidth="1.5"
                      />
                    ))
                  : [0, 1, 2, 3, 4, 5, 6].map((k) => (
                      <circle
                        key={k}
                        cx={122 + k * 9.3}
                        cy={246 + Math.sin((k / 6) * Math.PI) * 14}
                        r="3"
                        fill="#F4FAFF"
                        stroke="#9CA3AA"
                        strokeWidth="1"
                      />
                    ))}
                <circle cx="112" cy="140" r="5" fill="#B89558" />
                <circle cx="188" cy="140" r="5" fill="#B89558" />
              </svg>
              <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-burgundy-dark/80 to-transparent p-5 pt-16 text-white">
                <p className="font-display text-3xl font-semibold">{l.title}</p>
                <p className="text-sm text-white/80">{l.sub}</p>
              </div>
              {l.hot.map((h) => {
                const p = h.product;
                const key = `${i}-${p.id}`;
                const on = active === key;
                return (
                  <div key={key} className="absolute" style={{ left: `${h.x}%`, top: `${h.y}%` }} onClick={(e) => e.stopPropagation()}>
                    <button
                      aria-label={`View ${p.name}`}
                      onClick={() => setActive(on ? null : key)}
                      className="relative -ml-4 -mt-4 grid h-8 w-8 place-items-center rounded-full bg-white/90 text-burgundy shadow-lg"
                    >
                      <span className="absolute inset-0 animate-ping rounded-full bg-white/70" />
                      <Plus size={16} className={`relative transition ${on ? 'rotate-45' : ''}`} />
                    </button>
                    <AnimatePresence>
                      {on && (
                        <motion.div
                          initial={{ opacity: 0, y: 8, scale: 0.95 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0 }}
                          className={`absolute z-10 mt-2 flex w-56 sm:w-60 gap-2.5 sm:gap-3 bg-white p-2.5 shadow-2xl ${h.x < 45 ? '-left-4' : '-right-4'}`}
                        >
                          <Link href={`/products/${p.slug}`} className="h-20 w-16 shrink-0 overflow-hidden">
                            <ProductImage product={p} />
                          </Link>
                          <div className="min-w-0 flex-1">
                            <Link href={`/products/${p.slug}`} className="line-clamp-2 text-[13px] font-semibold leading-tight hover:text-burgundy">
                              {p.name}
                            </Link>
                            <p className="mt-1 text-sm font-bold text-burgundy">
                              {formatPrice(p.price)} <span className="text-xs font-normal text-gold-dark">{discountPct(p)}% off</span>
                            </p>
                            <button onClick={() => add(p.id)} className="mt-1.5 w-full bg-burgundy py-1.5 text-xs font-semibold text-white">
                              Add to Cart
                            </button>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>
          </Reveal>
        ))}
      </div>
    </section>
  );
}
