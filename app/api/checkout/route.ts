import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase';
import { computeTotals, CouponInfo } from '@/lib/pricing';
import { DbOrderItemRow, DbOrderRow, mapOrderToPlacedOrder, markOrderPaid, processCodOrder } from '@/lib/orders';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
export const maxDuration = 30;

const CheckoutSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variant: z.string().min(1),
        qty: z.number().int().min(1).max(10),
      })
    )
    .min(1, 'Your cart is empty.'),
  couponCode: z.string().trim().optional().nullable(),
  useWallet: z.boolean().default(false),
  paymentMethod: z.enum(['razorpay', 'cod']),
  expectedTotal: z.number().int().nonnegative().optional(),
  customer: z.object({
    name: z.string().trim().min(2, 'Please enter your full name.'),
    email: z.string().trim().email().optional().or(z.literal('')),
    phone: z.string().trim().refine((v) => v.replace(/\D/g, '').length >= 10, 'Enter a valid 10-digit mobile number.'),
  }),
  shipping: z.object({
    address: z.string().trim().min(5, 'Please enter your complete street address.'),
    city: z.string().trim().min(2, 'Please enter your city.'),
    state: z.string().trim().min(2, 'Please enter your state.'),
    pincode: z.string().trim().regex(/^[1-9][0-9]{5}$/, 'Please enter a valid 6-digit pincode.'),
  }),
});

export async function POST(req: Request) {
  try {
    const rawBody = await req.json();
    const parsed = CheckoutSchema.safeParse(rawBody);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid checkout details.' },
        { status: 400 }
      );
    }

    const input = parsed.data;
    const supabase = getSupabaseAdmin();
    const sessionUser = await getSessionUser();

    // 1. Load products from DB
    const productIds = Array.from(new Set(input.items.map((i) => i.productId)));
    const { data: prodRows, error: prodErr } = await supabase
      .from('products')
      .select('id, slug, sku, name, price, mrp, stock, is_active, images')
      .in('id', productIds);

    if (prodErr) {
      return NextResponse.json({ error: 'Unable to load products.' }, { status: 500 });
    }

    const prodMap = new Map<
      string,
      {
        id: string;
        slug: string;
        sku: string | null;
        name: string;
        price: number;
        mrp: number;
        stock: number;
        is_active: boolean;
        images: string[] | null;
      }
    >();
    for (const row of prodRows ?? []) {
      prodMap.set(row.id, row);
    }

    const unavailable: string[] = [];
    const qtyByProduct = new Map<string, number>();
    for (const item of input.items) {
      qtyByProduct.set(item.productId, (qtyByProduct.get(item.productId) ?? 0) + item.qty);
    }

    for (const item of input.items) {
      const p = prodMap.get(item.productId);
      const totalRequested = qtyByProduct.get(item.productId) ?? item.qty;
      if (!p || !p.is_active || p.stock <= 0 || totalRequested > p.stock) {
        unavailable.push(p?.name || 'Unavailable item');
      }
    }

    if (unavailable.length > 0) {
      return NextResponse.json(
        {
          error: `Some items are unavailable or out of stock: ${Array.from(new Set(unavailable)).join(', ')}`,
          unavailable: Array.from(new Set(unavailable)),
        },
        { status: 400 }
      );
    }

    // 2. Validate DB coupon and compute totals
    let coupon: CouponInfo | null = null;
    if (input.couponCode) {
      const code = input.couponCode.trim().toUpperCase();
      const { data: cRow } = await supabase
        .from('coupons')
        .select('code, pct, flat, min_subtotal, max_uses, used_count, active')
        .eq('code', code)
        .maybeSingle();

      if (cRow && cRow.active && (cRow.max_uses === null || cRow.used_count < cRow.max_uses)) {
        coupon = {
          code: cRow.code,
          pct: cRow.pct,
          flat: cRow.flat,
          minSubtotal: Number(cRow.min_subtotal ?? 0),
        };
      }
    }

    const pricingLines = input.items.map((item) => {
      const p = prodMap.get(item.productId)!;
      return { price: Number(p.price), mrp: Number(p.mrp), qty: item.qty };
    });
    const totals = computeTotals(pricingLines, coupon);

    if (coupon && totals.subtotal < (coupon.minSubtotal ?? 0)) {
      coupon = null;
    }

    if (input.expectedTotal !== undefined && input.expectedTotal !== totals.total) {
      return NextResponse.json(
        {
          error: 'Prices or shipping updated. Please review your new total and confirm.',
          totals,
        },
        { status: 409 }
      );
    }

    // 3. Wallet calculation (logged-in users only)
    let walletUsed = 0;
    if (input.useWallet && sessionUser && sessionUser.walletBalance > 0) {
      walletUsed = Math.min(sessionUser.walletBalance, totals.total);
    }
    const payable = Math.max(0, totals.total - walletUsed);
    const effectiveMethod: 'razorpay' | 'cod' | 'wallet' =
      payable === 0 ? 'wallet' : input.paymentMethod;

    // 3b. Atomically reserve coupon usage if applied
    if (coupon && totals.couponDiscount > 0) {
      const { data: reserved } = await supabase.rpc('increment_coupon_usage', {
        p_code: coupon.code,
      });
      if (!reserved) {
        return NextResponse.json(
          { error: 'This coupon has reached its usage limit or is no longer active.' },
          { status: 409 }
        );
      }
    }

    // 4. Insert order row first so we have order_no for wallet_debit ref
    const initialStatus = effectiveMethod === 'cod' ? 'confirmed' : 'pending';
    const { data: orderRow, error: orderErr } = await supabase
      .from('orders')
      .insert({
        user_id: sessionUser?.id ?? null,
        status: initialStatus,
        payment_method: effectiveMethod,
        payment_status: 'unpaid',
        customer_name: input.customer.name,
        customer_email: input.customer.email ? input.customer.email.toLowerCase() : null,
        customer_phone: input.customer.phone,
        ship_address: input.shipping.address,
        ship_city: input.shipping.city,
        ship_state: input.shipping.state,
        ship_pincode: input.shipping.pincode,
        subtotal: totals.subtotal,
        mrp_total: totals.mrpTotal,
        coupon_code: coupon?.code ?? null,
        coupon_discount: totals.couponDiscount,
        wallet_used: walletUsed,
        shipping_fee: totals.shipping,
        total: totals.total,
        payable,
      })
      .select('*')
      .single();

    if (orderErr || !orderRow) {
      return NextResponse.json({ error: 'Unable to create order.' }, { status: 500 });
    }

    const order = orderRow as DbOrderRow;

    // Debit wallet atomically if used
    if (walletUsed > 0 && sessionUser) {
      const { data: debited } = await supabase.rpc('wallet_debit', {
        p_user: sessionUser.id,
        p_amount: walletUsed,
        p_ref: order.order_no,
      });
      if (!debited) {
        await supabase.from('orders').delete().eq('id', order.id);
        return NextResponse.json(
          { error: 'Wallet balance changed. Please refresh and try again.' },
          { status: 409 }
        );
      }
    }

    // Insert order items
    const itemInserts = input.items.map((item) => {
      const p = prodMap.get(item.productId)!;
      return {
        order_id: order.id,
        product_id: p.id,
        name: p.name,
        slug: p.slug,
        sku: p.sku,
        image: p.images?.[0] ?? null,
        variant: item.variant,
        unit_price: Number(p.price),
        unit_mrp: Number(p.mrp),
        qty: item.qty,
      };
    });

    const { data: insertedItems, error: itemsErr } = await supabase
      .from('order_items')
      .insert(itemInserts)
      .select('*');

    if (itemsErr) {
      return NextResponse.json({ error: 'Unable to save order items.' }, { status: 500 });
    }

    await supabase.from('order_events').insert({
      order_id: order.id,
      status: initialStatus,
      note:
        effectiveMethod === 'cod'
          ? 'COD order placed & confirmed'
          : effectiveMethod === 'wallet'
          ? 'Order placed with VAISHN Wallet'
          : 'Order initiated, awaiting Razorpay payment',
    });

    // 5. Branch by payment method
    if (effectiveMethod === 'wallet') {
      const paidOrder = (await markOrderPaid(order.id)) ?? order;
      return NextResponse.json({
        mode: 'confirmed',
        orderNo: paidOrder.order_no,
        order: mapOrderToPlacedOrder(paidOrder, (insertedItems ?? []) as DbOrderItemRow[]),
      });
    }

    if (effectiveMethod === 'cod') {
      const codOrder = (await processCodOrder(order.id)) ?? order;
      return NextResponse.json({
        mode: 'confirmed',
        orderNo: codOrder.order_no,
        order: mapOrderToPlacedOrder(codOrder, (insertedItems ?? []) as DbOrderItemRow[]),
      });
    }

    // Razorpay REST API order creation
    const keyId = process.env.RAZORPAY_KEY_ID?.trim();
    const keySecret = process.env.RAZORPAY_KEY_SECRET?.trim();
    const publicKeyId = process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID?.trim() || keyId;

    if (!keyId || !keySecret || !publicKeyId) {
      return NextResponse.json(
        { error: 'Razorpay is not configured on the server.' },
        { status: 500 }
      );
    }

    const auth = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
    const rzpRes = await fetch('https://api.razorpay.com/v1/orders', {
      method: 'POST',
      headers: {
        Authorization: `Basic ${auth}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        amount: payable * 100,
        currency: 'INR',
        receipt: order.order_no,
        notes: { order_no: order.order_no },
      }),
      cache: 'no-store',
    });

    const rzpData = (await rzpRes.json()) as { id?: string; amount?: number; currency?: string; error?: { description?: string } };
    if (!rzpRes.ok || !rzpData?.id) {
      return NextResponse.json(
        { error: rzpData?.error?.description || 'Failed to initialize Razorpay order.' },
        { status: 502 }
      );
    }

    await supabase
      .from('orders')
      .update({ razorpay_order_id: rzpData.id, updated_at: new Date().toISOString() })
      .eq('id', order.id);

    return NextResponse.json({
      mode: 'razorpay',
      orderNo: order.order_no,
      razorpayOrderId: rzpData.id,
      amount: rzpData.amount ?? payable * 100,
      currency: rzpData.currency ?? 'INR',
      keyId: publicKeyId,
    });
  } catch (err) {
    console.error('[POST /api/checkout]', err);
    return NextResponse.json({ error: 'Unable to process checkout right now.' }, { status: 500 });
  }
}
