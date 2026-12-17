import { requireAdmin } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import AdminCouponsClient, { DbCouponRow } from './AdminCouponsClient';

export const dynamic = 'force-dynamic';

export default async function AdminCouponsPage() {
  await requireAdmin();
  const supabase = getSupabaseAdmin();
  const { data } = await supabase
    .from('coupons')
    .select('code, pct, flat, min_subtotal, max_uses, used_count, active')
    .order('code', { ascending: true });

  return <AdminCouponsClient initialCoupons={(data ?? []) as DbCouponRow[]} />;
}
