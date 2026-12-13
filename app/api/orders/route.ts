import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { DbOrderItemRow, DbOrderRow, mapOrderToPlacedOrder } from '@/lib/orders';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: orderRows, error } = await supabase
      .from('orders')
      .select('*')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);

    const orders = (orderRows ?? []) as DbOrderRow[];
    if (orders.length === 0) {
      return NextResponse.json({ orders: [] });
    }

    const orderIds = orders.map((o) => o.id);
    const { data: itemRows } = await supabase
      .from('order_items')
      .select('*')
      .in('order_id', orderIds);

    const itemsByOrder = new Map<string, DbOrderItemRow[]>();
    for (const item of (itemRows ?? []) as DbOrderItemRow[]) {
      const list = itemsByOrder.get(item.order_id) ?? [];
      list.push(item);
      itemsByOrder.set(item.order_id, list);
    }

    const mapped = orders.map((o) => mapOrderToPlacedOrder(o, itemsByOrder.get(o.id) ?? []));
    return NextResponse.json({ orders: mapped });
  } catch {
    return NextResponse.json({ error: 'Unable to load orders.' }, { status: 500 });
  }
}
