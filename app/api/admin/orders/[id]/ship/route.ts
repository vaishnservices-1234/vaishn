import { NextResponse } from 'next/server';
import { assertAdmin } from '@/lib/admin-auth';
import { DbOrderItemRow, DbOrderRow } from '@/lib/orders';
import { createShiprocketShipment } from '@/lib/shiprocket';
import { getSupabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function POST(_req: Request, { params }: { params: { id: string } }) {
  const auth = await assertAdmin();
  if ('error' in auth) return auth.error;

  try {
    const supabase = getSupabaseAdmin();
    const { data: orderRow } = await supabase
      .from('orders')
      .select('*')
      .eq('id', params.id)
      .maybeSingle();

    if (!orderRow) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    const order = orderRow as DbOrderRow;
    const { data: itemRows } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', order.id);

    const items = (itemRows ?? []) as DbOrderItemRow[];
    const productIds = items.map((i) => i.product_id).filter((id): id is string => Boolean(id));
    const weightMap = new Map<string, number>();
    if (productIds.length > 0) {
      const { data: prodRows } = await supabase
        .from('products')
        .select('id, weight_grams')
        .in('id', productIds);
      for (const pr of (prodRows ?? []) as { id: string; weight_grams: number }[]) {
        weightMap.set(pr.id, Number(pr.weight_grams || 100));
      }
    }

    const res = await createShiprocketShipment(
      order,
      items.map((it) => ({
        name: it.name,
        sku: it.sku,
        qty: it.qty,
        unit_price: it.unit_price,
        weight_grams: it.product_id ? weightMap.get(it.product_id) ?? 100 : 100,
      }))
    );

    const { data: refreshed } = await supabase
      .from('orders')
      .select('*')
      .eq('id', order.id)
      .single();

    if (!res.ok) {
      return NextResponse.json({ error: res.error || 'Shiprocket shipment failed.', order: refreshed }, { status: 502 });
    }

    return NextResponse.json({ ok: true, order: refreshed });
  } catch {
    return NextResponse.json({ error: 'Unable to create Shiprocket shipment.' }, { status: 500 });
  }
}
