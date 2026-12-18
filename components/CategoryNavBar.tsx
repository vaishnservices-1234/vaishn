'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Sparkles,
  Gem,
  CircleDot,
  Circle,
  Watch,
  Link2,
  Crown,
  LayoutGrid,
  Layers,
  ArrowRight,
  type LucideIcon,
} from 'lucide-react';
import { collections, formatPrice, specialCollectionLinks } from '@/lib/data';
import { useCatalog } from '@/lib/catalog-context';
import ProductImage from './ProductImage';

interface NavCategoryItem {
  key: string;
  label: string;
  href: string;
  icon: LucideIcon;
  links: [string, string][];
}

const navCategories: NavCategoryItem[] = [
  {
    key: 'all-jewellery',
    label: 'All Jewellery',
    href: '/collections/all-jewellery',
    icon: Sparkles,
    links: [
      ['All Jewellery', '/collections/all-jewellery'],
      ['New Arrivals', '/collections/new-arrivals'],
      ['Best Sellers', '/collections/best-sellers'],
      ["Women's Jewellery", '/collections/women'],
      ["Men's Jewellery", '/collections/men'],
      ['Offers (50%+ Off)', '/collections/offers'],
    ],
  },
  {
    key: 'earrings',
    label: 'Earrings',
    href: '/collections/earrings',
    icon: Gem,
    links: [
      ['All Earrings', '/collections/earrings'],
      ['Gold Plated', '/collections/gold-plated'],
      ['Party Wear', '/collections/party-wear'],
      ['Daily Wear', '/collections/daily-wear'],
      ['Festive Collection', '/collections/festive-collection'],
    ],
  },
  {
    key: 'bracelets',
    label: 'Bracelets',
    href: '/collections/bracelets',
    icon: CircleDot,
    links: [
      ['All Bracelets', '/collections/bracelets'],
      ["Women's", '/collections/women'],
      ["Men's", '/collections/men'],
      ['Gold Plated', '/collections/gold-plated'],
      ['Daily Wear', '/collections/daily-wear'],
    ],
  },
  {
    key: 'rings',
    label: 'Rings',
    href: '/collections/rings',
    icon: Circle,
    links: [
      ['All Rings', '/collections/rings'],
      ["Women's", '/collections/women'],
      ["Men's", '/collections/men'],
      ['Party Wear', '/collections/party-wear'],
      ['Festive Collection', '/collections/festive-collection'],
    ],
  },
  {
    key: 'watches',
    label: 'Watches',
    href: '/collections/watches',
    icon: Watch,
    links: [
      ['All Watches', '/collections/watches'],
      ["Women's", '/collections/women'],
      ["Men's", '/collections/men'],
      ['Gold Plated', '/collections/gold-plated'],
      ['Daily Wear', '/collections/daily-wear'],
    ],
  },
  {
    key: 'chains',
    label: 'Chains',
    href: '/collections/chains',
    icon: Link2,
    links: [
      ['All Chains', '/collections/chains'],
      ["Women's", '/collections/women'],
      ["Men's", '/collections/men'],
      ['Gold Plated', '/collections/gold-plated'],
      ['Party Wear', '/collections/party-wear'],
    ],
  },
  {
    key: 'gold-plated',
    label: 'Gold Plated',
    href: '/collections/gold-plated',
    icon: Crown,
    links: [
      ['All Gold Plated', '/collections/gold-plated'],
      ['Earrings', '/collections/earrings'],
      ['Chains', '/collections/chains'],
      ['Bracelets', '/collections/bracelets'],
      ['Festive Collection', '/collections/festive-collection'],
    ],
  },
  {
    key: 'others',
    label: 'Others',
    href: '/collections/others',
    icon: LayoutGrid,
    links: [
      ['All Others', '/collections/others'],
      ['Festive Collection', '/collections/festive-collection'],
      ['Party Wear', '/collections/party-wear'],
      ['Offers (50%+ Off)', '/collections/offers'],
    ],
  },
  {
    key: 'new-arrivals',
    label: 'Collections',
    href: '/collections/new-arrivals',
    icon: Layers,
    links: specialCollectionLinks,
  },
];

export default function CategoryNavBar() {
  const { products } = useCatalog();
  const [hoveredKey, setHoveredKey] = useState<string | null>(null);

  const activeItem = useMemo(
    () => navCategories.find((c) => c.key === hoveredKey) ?? null,
    [hoveredKey]
  );

  const activeMeta = activeItem ? collections[activeItem.key] : null;
  const previewProducts = useMemo(() => {
    if (!activeItem || !activeMeta) return [];
    return products.filter(activeMeta.filter).slice(0, 4);
  }, [activeItem, activeMeta, products]);

  return (
    <nav
      aria-label="Category navigation"
      onMouseLeave={() => setHoveredKey(null)}
      className="hidden md:block relative border-b border-gold/20 bg-white/95 backdrop-blur-md"
    >
      <div className="mx-auto flex h-12 max-w-[1440px] items-center justify-between gap-2 px-6 lg:px-10">
        {navCategories.map((item) => {
          const Icon = item.icon;
          const isActive = hoveredKey === item.key;
          return (
            <div
              key={item.key}
              onMouseEnter={() => setHoveredKey(item.key)}
              className="relative flex h-full items-center"
            >
              <Link
                href={item.href}
                onClick={() => setHoveredKey(null)}
                className={`inline-flex items-center gap-2 whitespace-nowrap px-2 py-1.5 text-[13px] font-medium tracking-wide transition-colors ${
                  isActive ? 'text-burgundy' : 'text-charcoal/85 hover:text-burgundy'
                }`}
              >
                <Icon
                  size={16}
                  strokeWidth={1.6}
                  className={isActive ? 'text-burgundy' : 'text-charcoal/70'}
                />
                <span>{item.label}</span>
              </Link>
              {isActive && (
                <motion.span
                  layoutId="cat-nav-underline"
                  className="absolute inset-x-1 bottom-0 h-[2px] bg-burgundy"
                />
              )}
            </div>
          );
        })}
      </div>

      {/* Hover Dropdown Panel */}
      <AnimatePresence>
        {activeItem && activeMeta && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="absolute inset-x-0 top-full z-40 border-b border-gold/30 bg-[#FAF6F0] shadow-xl"
          >
            <div className="mx-auto grid max-w-[1440px] grid-cols-12 gap-8 px-8 py-6">
              {/* Left: Category Details & Quick Links */}
              <div className="col-span-4 border-r border-gold/20 pr-6 flex flex-col justify-between">
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-gold-dark">
                    {activeItem.label}
                  </p>
                  <p className="mt-1.5 text-xs leading-relaxed text-charcoal/70">
                    {activeMeta.desc}
                  </p>
                  <ul className="mt-4 grid grid-cols-2 gap-x-4 gap-y-2">
                    {activeItem.links.map(([label, href]) => (
                      <li key={href + label}>
                        <Link
                          href={href}
                          onClick={() => setHoveredKey(null)}
                          className="text-xs font-medium text-charcoal/85 hover:text-burgundy hover:underline underline-offset-4 transition"
                        >
                          {label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>

                <Link
                  href={activeItem.href}
                  onClick={() => setHoveredKey(null)}
                  className="mt-5 inline-flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-burgundy hover:underline"
                >
                  View All {activeItem.label} <ArrowRight size={13} />
                </Link>
              </div>

              {/* Right: Live Featured Products */}
              <div className="col-span-8">
                <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.18em] text-charcoal/55">
                  Featured in {activeItem.label}
                </p>
                {previewProducts.length === 0 ? (
                  <p className="py-8 text-xs text-charcoal/60">
                    Explore {activeItem.label} in our full catalogue.
                  </p>
                ) : (
                  <div className="grid grid-cols-4 gap-4">
                    {previewProducts.map((p) => (
                      <Link
                        key={p.id}
                        href={`/products/${p.slug}`}
                        onClick={() => setHoveredKey(null)}
                        className="group rounded-xl border border-gold/20 bg-white p-2.5 transition hover:border-burgundy hover:shadow-md"
                      >
                        <div className="aspect-[4/5] w-full overflow-hidden rounded-lg bg-ivory-deep">
                          <ProductImage
                            product={p}
                            className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                          />
                        </div>
                        <p className="mt-2 line-clamp-1 text-xs font-semibold text-charcoal group-hover:text-burgundy">
                          {p.name}
                        </p>
                        <p className="mt-0.5 text-xs font-bold text-burgundy">
                          {formatPrice(p.price)}
                        </p>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </nav>
  );
}
