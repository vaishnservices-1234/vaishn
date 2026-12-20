'use client';
import Link from 'next/link';
import { useMemo, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import {
  Gem,
  Shirt,
  Footprints,
  Sparkles,
  Watch,
  ArrowRight,
  type LucideIcon,
} from 'lucide-react';
import { collections, formatPrice, subCategoriesByCategory } from '@/lib/data';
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
    key: 'jewellery',
    label: 'Jewellery',
    href: '/collections/jewellery',
    icon: Gem,
    links: subCategoriesByCategory.jewellery.map((s) => [s.label, `/collections/${s.slug}`]),
  },
  {
    key: 'clothing',
    label: 'Clothing',
    href: '/collections/clothing',
    icon: Shirt,
    links: subCategoriesByCategory.clothing.map((s) => [s.label, `/collections/${s.slug}`]),
  },
  {
    key: 'footwear',
    label: 'Footwear',
    href: '/collections/footwear',
    icon: Footprints,
    links: subCategoriesByCategory.footwear.map((s) => [s.label, `/collections/${s.slug}`]),
  },
  {
    key: 'daily-essentials',
    label: 'Daily Essentials',
    href: '/collections/daily-essentials',
    icon: Sparkles,
    links: [
      ['All Daily Essentials', '/collections/daily-essentials'],
      ['Daily Wear', '/collections/daily-wear'],
      ['Under ₹499', '/collections/under-499'],
      ['Under ₹999', '/collections/under-999'],
      ['All Products', '/collections/all-jewellery'],
    ],
  },
  {
    key: 'accessories',
    label: 'Accessories',
    href: '/collections/accessories',
    icon: Watch,
    links: subCategoriesByCategory.accessories.map((s) => [s.label, `/collections/${s.slug}`]),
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
      className="hidden md:block relative z-30 border-b border-gold/20 bg-white/95 backdrop-blur-md"
    >
      <div className="no-scrollbar mx-auto flex h-11 md:h-12 max-w-[1200px] items-center justify-start md:justify-center gap-4 sm:gap-6 md:gap-8 lg:gap-14 overflow-x-auto px-3 sm:px-6">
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

      {/* Hover Dropdown Panel (Desktop) */}
      <AnimatePresence>
        {activeItem && activeMeta && (
          <motion.div
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.16 }}
            className="hidden md:block absolute inset-x-0 top-full z-40 border-b border-gold/30 bg-[#FAF6F0] shadow-xl"
          >
            <div className="mx-auto grid max-w-[1320px] grid-cols-12 gap-8 px-8 py-6">
              {/* Left: Category Details & Subcategories */}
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
