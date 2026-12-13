import { createHmac, timingSafeEqual } from 'node:crypto';
import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { cancelPendingOrder, markOrderPaid } from '@/lib/orders';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const secret = process.env.RAZORPAY_WEBHOOK_SECRET?.trim();
    if (!secret) {
      return NextResponse.json({ error: 'Webhook secret not configured.' }, { status: 500 });
    }

    const rawBody = await req.text();
    const sig = req.headers.get('x-razorpay-signature') || '';
    const expected = createHmac('sha256', secret).update(rawBody).digest('hex');

    const sigBuf = Buffer.from(sig, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (!sig || sigBuf.length !== expBuf.length || !timingSafeEqual(sigBuf, expBuf)) {
      return NextResponse.json({ error: 'Invalid webhook signature.' }, { status: 401 });
    }

    const event = JSON.parse(rawBody) as {
      event?: string;
      payload?: {
        payment?: { entity?: { id?: string; order_id?: string; error_description?: string } };
        order?: { entity?: { id?: string } };
      };
    };

    const paymentEntity = event?.payload?.payment?.entity;
    const rzpOrderId = paymentEntity?.order_id || event?.payload?.order?.entity?.id;
    const rzpPaymentId = paymentEntity?.id;

    if (!rzpOrderId) {
      return NextResponse.json({ ok: true });
    }

    const supabase = getSupabaseAdmin();
    const { data: orderRow } = await supabase
      .from('orders')
      .select('id')
      .eq('razorpay_order_id', rzpOrderId)
      .maybeSingle();

    if (!orderRow) {
      return NextResponse.json({ ok: true });
    }

    if (event.event === 'payment.captured' || event.event === 'order.paid') {
      await markOrderPaid(orderRow.id, rzpPaymentId);
    } else if (event.event === 'payment.failed') {
      await cancelPendingOrder(
        orderRow.id,
        'failed',
        paymentEntity?.error_description || 'Razorpay payment failed'
      );
    }

    return NextResponse.json({ ok: true });
  } catch (err) {
    console.error('[POST /api/razorpay/webhook]', err);
    return NextResponse.json({ error: 'Webhook processing error.' }, { status: 500 });
  }
}
