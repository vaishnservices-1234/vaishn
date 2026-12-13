import { requireAdmin } from '@/lib/admin-auth';
import { DbOrderRow } from '@/lib/orders';
import { getSupabaseAdmin } from '@/lib/supabase';
import AdminOrdersClient from './AdminOrdersClient';

export const dynamic = 'force-dynamic';

export default async function AdminOrdersPage() {
  await requireAdmin();
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from('orders')
    .select('*')
    .order('created_at', { ascending: false })
    .limit(200);

  return <AdminOrdersClient initialOrders={(data ?? []) as DbOrderRow[]} />;
}
