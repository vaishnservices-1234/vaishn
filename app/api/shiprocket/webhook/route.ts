import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

function mapShiprocketStatus(srStatus: string): string | null {
  const s = srStatus.trim().toLowerCase();
  if (s.includes('delivered')) return 'delivered';
  if (s.includes('out for delivery')) return 'out_for_delivery';
  if (s.includes('cancel') || s.includes('rto')) return 'cancelled';
  if (s.includes('ship') || s.includes('transit') || s.includes('picked up') || s.includes('dispatch')) {
    return 'shipped';
  }
  return null;
}

export async function POST(req: Request) {
  try {
    const token = process.env.SHIPROCKET_WEBHOOK_TOKEN?.trim();
    const headerToken = req.headers.get('x-api-key')?.trim();

    if (!token || headerToken !== token) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const body = (await req.json()) as {
      order_id?: string;
      awb?: string;
      courier_name?: string;
      current_status?: string;
      shipment_status?: string;
    };

    const orderNo = body?.order_id?.trim();
    const awb = body?.awb?.trim();
    const srStatus = (body?.current_status || body?.shipment_status || '').trim();

    if (!orderNo && !awb) {
      return NextResponse.json({ ok: true });
    }

    const supabase = getSupabaseAdmin();
    let query = supabase.from('orders').select('id, status');
    if (orderNo) {
      query = query.eq('order_no', orderNo);
    } else if (awb) {
      query = query.eq('awb', awb);
    }

    const { data: orderRow } = await query.maybeSingle();
    if (!orderRow) {
      return NextResponse.json({ ok: true });
    }

    const mappedStatus = srStatus ? mapShiprocketStatus(srStatus) : null;
    const updates: Record<string, unknown> = {
      updated_at: new Date().toISOString(),
    };
    if (srStatus) updates.shiprocket_status = srStatus;
    if (awb) updates.awb = awb;
    if (body.courier_name) updates.courier = body.courier_name;
    if (mappedStatus) updates.status = mappedStatus;

    await supabase.from('orders').update(updates).eq('id', orderRow.id);

    await supabase.from('order_events').insert({
      order_id: orderRow.id,
      status: mappedStatus || orderRow.status,
      note: srStatus ? `Shiprocket: ${srStatus}${awb ? ` (AWB: ${awb})` : ''}` : 'Shiprocket webhook update',
    });

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[POST /api/shiprocket/webhook]', err);
    return NextResponse.json({ error: 'Webhook processing error.' }, { status: 500 });
  }
}
