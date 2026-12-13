import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/admin-auth';
import { DbProductRow, mapDbProduct } from '@/lib/catalog';
import { getSupabaseAdmin } from '@/lib/supabase';
import AdminProductForm from '@/components/admin/AdminProductForm';

export const dynamic = 'force-dynamic';

export default async function EditProductPage({ params }: { params: { id: string } }) {
  await requireAdmin();
  const supabase = getSupabaseAdmin();
  const { data } = await supabase.from('products').select('*').eq('id', params.id).maybeSingle();
  if (!data) notFound();
  return <AdminProductForm initial={mapDbProduct(data as DbProductRow)} />;
}
