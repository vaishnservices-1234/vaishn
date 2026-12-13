import { requireAdmin } from '@/lib/admin-auth';
import { getAllProductsAdmin } from '@/lib/catalog';
import AdminProductsClient from './AdminProductsClient';

export const dynamic = 'force-dynamic';

export default async function AdminProductsPage() {
  await requireAdmin();
  const products = await getAllProductsAdmin();
  return <AdminProductsClient initialProducts={products} />;
}
