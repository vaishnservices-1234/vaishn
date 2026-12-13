import { notFound } from 'next/navigation';
import { requireAdmin } from '@/lib/admin-auth';
import { DbOrderItemRow, DbOrderRow } from '@/lib/orders';
import { getSupabaseAdmin } from '@/lib/supabase';
import AdminOrderDetailClient from './AdminOrderDetailClient';

export const dynamic = 'force-dynamic';

export default async function AdminOrderDetailPage({ params }: { params: { id: string } }) {
  await requireAdmin();
  const supabase = getSupabaseAdmin();

  const [{ data: order }, { data: items }, { data: events }] = await Promise.all([
    supabase.from('orders').select('*').eq('id', params.id).maybeSingle(),
    supabase.from('order_items').select('*').eq('order_id', params.id),
    supabase.from('order_events').select('*').eq('order_id', params.id).order('created_at', { ascending: true }),
  ]);

  if (!order) notFound();

  return (
    <AdminOrderDetailClient
      initialOrder={order as DbOrderRow}
      items={(items ?? []) as DbOrderItemRow[]}
      initialEvents={(events ?? []) as { id: string; status: string; note: string | null; created_at: string }[]}
    />
  );
}
