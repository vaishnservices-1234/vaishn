import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSupabaseAdmin } from '@/lib/supabase';
import { cancelPendingOrder } from '@/lib/orders';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CancelSchema = z.object({
  razorpayOrderId: z.string().min(1).optional(),
  orderNo: z.string().min(1).optional(),
  reason: z.enum(['cancelled', 'failed']).default('cancelled'),
  note: z.string().optional(),
});

export async function POST(req: Request) {
  try {
    const parsed = CancelSchema.safeParse(await req.json());
    if (!parsed.success || (!parsed.data.razorpayOrderId && !parsed.data.orderNo)) {
      return NextResponse.json({ error: 'Order reference is required.' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    let query = supabase.from('orders').select('id');
    if (parsed.data.razorpayOrderId) {
      query = query.eq('razorpay_order_id', parsed.data.razorpayOrderId);
    } else if (parsed.data.orderNo) {
      query = query.eq('order_no', parsed.data.orderNo);
    }

    const { data: orderRow } = await query.maybeSingle();
    if (!orderRow) {
      return NextResponse.json({ ok: true });
    }

    await cancelPendingOrder(orderRow.id, parsed.data.reason, parsed.data.note);
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Unable to cancel order.' }, { status: 500 });
  }
}
