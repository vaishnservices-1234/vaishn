'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Home, Layers, BadgePercent, Heart, ShoppingBag } from 'lucide-react';
import { useStore } from '@/lib/store';

export default function MobileBottomNav() {
  const pathname = usePathname();
  const { wishlist, count, openCart, openDrawer } = useStore();

  // Hide on checkout page or product page so it doesn't interfere with payment or sticky buy bar
  if (pathname === '/checkout' || pathname?.startsWith('/products/')) return null;

  const onOffers = pathname === '/collections/offers';

  return (
    <nav
      aria-label="Mobile Navigation"
      className="fixed bottom-0 inset-x-0 z-30 md:hidden border-t border-gold/25 bg-[#FAF6F0]/95 backdrop-blur-lg shadow-[0_-6px_24px_rgba(36,33,31,0.08)]"
      style={{ paddingBottom: 'max(env(safe-area-inset-bottom, 0px), 6px)' }}
    >
      <div className="grid grid-cols-5 h-[60px] items-end px-1 pb-1.5 text-center">
        {/* 1. Home */}
        <Link
          href="/"
          className={`flex flex-col items-center justify-center h-full pt-1.5 transition-colors active:scale-95 ${
            pathname === '/' ? 'text-burgundy' : 'text-charcoal/65 hover:text-burgundy'
          }`}
        >
          <Home size={20} strokeWidth={pathname === '/' ? 2.2 : 1.7} />
          <span className="text-[10px] font-medium tracking-tight mt-1">Home</span>
        </Link>

        {/* 2. Categories Drawer */}
        <button
          onClick={openDrawer}
          type="button"
          className="flex flex-col items-center justify-center h-full pt-1.5 text-charcoal/65 hover:text-burgundy transition-colors active:scale-95"
        >
          <Layers size={20} strokeWidth={1.7} />
          <span className="text-[10px] font-medium tracking-tight mt-1">Categories</span>
        </button>

        {/* 3. Offers (Raised Tactile Center Button) */}
        <Link
          href="/collections/offers"
          className="flex flex-col items-center justify-end h-full relative group active:scale-95 transition-transform"
        >
          <span
            className={`-mt-4 grid h-10 w-10 place-items-center rounded-full border-2 border-[#FAF6F0] shadow-[0_4px_14px_rgba(90,37,54,0.28)] transition-all ${
              onOffers
                ? 'bg-gradient-to-br from-gold-dark to-gold text-white scale-105'
                : 'bg-gradient-to-br from-burgundy to-burgundy-dark text-gold-light group-hover:scale-105'
            }`}
          >
            <BadgePercent size={19} strokeWidth={2} />
          </span>
          <span
            className={`text-[10px] tracking-tight mt-0.5 ${
              onOffers ? 'font-bold text-burgundy' : 'font-semibold text-burgundy/90'
            }`}
          >
            Offers
          </span>
        </Link>

        {/* 4. Wishlist */}
        <Link
          href="/wishlist"
          className={`flex flex-col items-center justify-center h-full pt-1.5 relative transition-colors active:scale-95 ${
            pathname === '/wishlist' ? 'text-burgundy' : 'text-charcoal/65 hover:text-burgundy'
          }`}
        >
          <div className="relative">
            <Heart
              size={20}
              strokeWidth={pathname === '/wishlist' ? 2.2 : 1.7}
              className={pathname === '/wishlist' ? 'fill-burgundy' : ''}
            />
            {wishlist.length > 0 && (
              <span className="absolute -top-1.5 -right-2 grid h-4 min-w-[16px] place-items-center rounded-full bg-gold px-1 text-[9px] font-bold text-white shadow-sm">
                {wishlist.length}
              </span>
            )}
          </div>
          <span className="text-[10px] font-medium tracking-tight mt-1">Wishlist</span>
        </Link>

        {/* 5. Bag */}
        <button
          onClick={openCart}
          type="button"
          className="flex flex-col items-center justify-center h-full pt-1.5 relative text-charcoal/65 hover:text-burgundy transition-colors active:scale-95"
        >
          <div className="relative">
            <ShoppingBag size={20} strokeWidth={1.7} />
            {count > 0 && (
              <span className="absolute -top-1.5 -right-2 grid h-4 min-w-[16px] place-items-center rounded-full bg-burgundy px-1 text-[9px] font-bold text-white shadow-sm">
                {count}
              </span>
            )}
          </div>
          <span className="text-[10px] font-medium tracking-tight mt-1">Bag</span>
        </button>
      </div>
    </nav>
  );
}
