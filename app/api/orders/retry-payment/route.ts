import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth';
import { DbOrderItemRow, DbOrderRow } from '@/lib/orders';
import { getSupabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const RetrySchema = z.object({
  orderNo: z.string().trim().min(1, 'Order number is required.'),
  contact: z.string().trim().optional(),
});

export async function POST(req: Request) {
  try {
    const parsed = RetrySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Order number is required.' }, { status: 400 });
    }

    const orderNo = parsed.data.orderNo.toUpperCase();
    const contact = (parsed.data.contact || '').trim();
    const supabase = getSupabaseAdmin();

    const { data: orderData } = await supabase
      .from('orders')
      .select('*')
      .eq('order_no', orderNo)
      .maybeSingle();

    if (!orderData) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    const order = orderData as DbOrderRow;
    const sessionUser = await getSessionUser();

    // Verify ownership via signed-in user or matching phone/email
    const isOwner = Boolean(sessionUser && order.user_id && sessionUser.id === order.user_id);
    let contactMatch = false;
    if (contact) {
      const contactEmail = contact.toLowerCase();
      const contactDigits = contact.replace(/\D/g, '').slice(-10);
      const orderDigits = (order.customer_phone || '').replace(/\D/g, '').slice(-10);
      const orderEmail = (order.customer_email || '').trim().toLowerCase();
      const phoneMatch = contactDigits.length >= 10 && orderDigits.length >= 10 && contactDigits === orderDigits;
      const emailMatch = Boolean(orderEmail && contactEmail === orderEmail);
      contactMatch = phoneMatch || emailMatch;
    }

    if (!isOwner && !contactMatch) {
      return NextResponse.json({ error: 'Unauthorized to pay for this order.' }, { status: 403 });
    }

    if (order.payment_status === 'paid') {
      return NextResponse.json({ error: 'This order is already paid.' }, { status: 400 });
    }

    if (order.payment_method !== 'razorpay' || (order.status !== 'pending' && order.status !== 'failed')) {
      return NextResponse.json(
        { error: 'This order is not eligible for online payment.' },
        { status: 400 }
      );
    }

    // Check product availability & stock before taking payment
    const { data: itemRows } = await supabase
      .from('order_items')
      .select('*')
      .eq('order_id', order.id);

    const items = (itemRows ?? []) as DbOrderItemRow[];
    const productIds = items.map((i) => i.product_id).filter((id): id is string => Boolean(id));
    if (productIds.length > 0) {
      const { data: prodRows } = await supabase
        .from('products')
        .select('id, name, stock, is_active')
        .in('id', productIds);

      const prodMap = new Map<string, { name: string; stock: number; is_active: boolean }>();
      for (const p of prodRows ?? []) {
        prodMap.set(p.id, p);
      }

      const out: string[] = [];
      for (const it of items) {
        if (!it.product_id) continue;
        const p = prodMap.get(it.product_id);
        if (!p || !p.is_active || p.stock < it.qty) {
          out.push(it.name);
        }
      }
      if (out.length > 0) {
        return NextResponse.json(
          { error: `Some items are no longer in stock: ${out.join(', ')}` },
          { status: 400 }
        );
      }
    }

    // If order was previously marked failed (which refunded wallet & decremented coupon), re-reserve them
    if (order.status === 'failed') {
      if (order.coupon_code && order.coupon_discount > 0) {
        const { data: reserved } = await supabase.rpc('increment_coupon_usage', {
          p_code: order.coupon_code,
        });
        if (!reserved) {
          return NextResponse.json(
            { error: 'The coupon used on this order is no longer available. Please place a new order.' },
            { status: 409 }
          );
        }
      }

      if (order.wallet_used > 0 && order.user_id) {
        const { data: debited } = await supabase.rpc('wallet_debit', {
          p_user: order.user_id,
          p_amount: order.wallet_used,
          p_ref: order.order_no,
        });
        if (!debited) {
          if (order.coupon_code && order.coupon_discount > 0) {
            await supabase.rpc('decrement_coupon_usage', { p_code: order.coupon_code });
          }
          return NextResponse.json(
            { error: 'Insufficient wallet balance to retry this order. Please place a new order.' },
            { status: 409 }
          );
        }
      }
    }

    // Create a fresh Razorpay order for the payable amount
    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    const publicKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() || keyId;

    if (!keyId || !keySecret || !publicKeyId) {
      return NextResponse.json({ error: 'Razorpay is not configured on the server.' }, { status: 500 });
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: Number(order.payable) * 100,
        currency: 'INR',
        receipt: order.order_no,
        notes: { order_no: order.order_no, retry: 'true' },
      }),
      cache: 'no-store',
    });

    const rzpData = (await rzpRes.json()) as {
      id?: string;
      amount?: number;
      currency?: string;
      error?: { description?: string };
    };

    if (!rzpRes.ok || !rzpData?.id) {
      return NextResponse.json(
        { error: rzpData?.error?.description || 'Failed to initialize Razorpay order.' },
        { status: 502 }
      );
    }

    await supabase
      .from('orders')
      .update({
        status: 'pending',
        payment_status: 'unpaid',
        razorpay_order_id: rzpData.id,
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id);

    return NextResponse.json({
      orderNo: order.order_no,
      razorpayOrderId: rzpData.id,
      amount: rzpData.amount ?? Number(order.payable) * 100,
      currency: rzpData.currency ?? 'INR',
      keyId: publicKeyId,
      customer: {
        name: order.customer_name,
        email: order.customer_email || undefined,
        contact: order.customer_phone,
      },
    });
  } catch (err) {
    console.error('[POST /api/orders/retry-payment]', err);
    return NextResponse.json({ error: 'Unable to initialize payment right now.' }, { status: 500 });
  }
}
