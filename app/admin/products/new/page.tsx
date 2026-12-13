import { requireAdmin } from '@/lib/admin-auth';
import AdminProductForm from '@/components/admin/AdminProductForm';

export const dynamic = 'force-dynamic';

export default async function NewProductPage() {
  await requireAdmin();
  return <AdminProductForm />;
}
