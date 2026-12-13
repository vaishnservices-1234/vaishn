import { getCatalog } from '@/lib/catalog';
import { CatalogProvider } from '@/lib/catalog-context';
import { StoreProvider } from '@/lib/store';
import AnnouncementBar from '@/components/AnnouncementBar';
import Header from '@/components/Header';
import BrandBanner from '@/components/BrandBanner';
import Footer from '@/components/Footer';
import CartDrawer from '@/components/CartDrawer';
import SearchOverlay from '@/components/SearchOverlay';
import MobileBottomNav from '@/components/MobileBottomNav';

export const dynamic = 'force-dynamic';

export default async function ShopLayout({ children }: { children: React.ReactNode }) {
  const products = await getCatalog();

  return (
    <CatalogProvider products={products}>
      <StoreProvider>
        <div className="sticky top-0 z-50 w-full bg-[#FAF6F0]">
          <AnnouncementBar />
          <Header />
        </div>
        <main className="pb-16 md:pb-0 min-h-[60vh]">{children}</main>
        <BrandBanner />
        <Footer />
        <CartDrawer />
        <SearchOverlay />
        <MobileBottomNav />
      </StoreProvider>
    </CatalogProvider>
  );
}
