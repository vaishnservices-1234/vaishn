import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSupabaseAdmin } from '@/lib/supabase';
import { DbOrderItemRow, mapOrderToPlacedOrder, markOrderPaid } from '@/lib/orders';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const VerifySchema = z.object({
  razorpay_order_id: z.string().min(1),
  razorpay_payment_id: z.string().min(1),
  razorpay_signature: z.string().min(1),
});

export async function POST(req: Request) {
  try {
    const parsed = VerifySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ verified: false, error: 'Missing payment verification fields.' }, { status: 400 });
    }

    const secret = process.env.RAZORPAY_KEY_SECRET?.trim();
    if (!secret) {
      return NextResponse.json({ verified: false, error: 'Razorpay secret not configured.' }, { status: 500 });
    }

    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = parsed.data;
    const expected = createHmac('sha256', secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    const sigBuf = Buffer.from(razorpay_signature, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
      return NextResponse.json({ verified: false, error: 'Invalid payment signature.' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: orderRow } = await supabase
      .from('orders')
      .select('id')
      .eq('razorpay_order_id', razorpay_order_id)
      .maybeSingle();

    if (!orderRow) {
      return NextResponse.json({ verified: false, error: 'Order not found.' }, { status: 404 });
    }

    const paid = await markOrderPaid(orderRow.id, razorpay_payment_id);
    if (!paid) {
      return NextResponse.json({ verified: false, error: 'Order update failed.' }, { status: 500 });
    }

    const { data: itemRows } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', paid.id);

    return NextResponse.json({
      verified: true,
      order: mapOrderToPlacedOrder(paid, (itemRows ?? []) as DbOrderItemRow[]),
    });
  } catch (err) {
    console.error('[POST /api/checkout/verify]', err);
    return NextResponse.json({ verified: false, error: 'Unable to verify payment.' }, { status: 500 });
  }
}
