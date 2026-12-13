import { NextResponse } from 'next/server';
import { assertAdmin } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const auth = await assertAdmin();
  if ('error' in auth) return auth.error;

  try {
    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status')?.trim() || '';
    const paymentStatus = searchParams.get('paymentStatus')?.trim() || '';
    const q = searchParams.get('q')?.trim() || '';

    const supabase = getSupabaseAdmin();
    let query = supabase
      .from('orders')
      .select('*')
      .order('created_at', { ascending: false })
      .limit(200);

    if (status) query = query.eq('status', status);
    if (paymentStatus) query = query.eq('payment_status', paymentStatus);
    if (q) {
      const clean = q.replace(/[,%()]/g, '');
      query = query.or(
        `order_no.ilike.%${clean}%,customer_name.ilike.%${clean}%,customer_phone.ilike.%${clean}%`
      );
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ orders: data ?? [] });
  } catch {
    return NextResponse.json({ error: 'Unable to load orders.' }, { status: 500 });
  }
}
