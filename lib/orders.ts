import { getSupabaseAdmin } from './supabase';
import { createShiprocketShipment } from './shiprocket';
import type { PlacedOrder } from './store';

export interface DbOrderRow {
  id: string;
  order_no: string;
  user_id: string | null;
  status: string;
  payment_method: 'razorpay' | 'cod' | 'wallet';
  payment_status: 'unpaid' | 'paid' | 'failed' | 'refunded';
  customer_name: string;
  customer_email: string | null;
  customer_phone: string;
  ship_address: string;
  ship_city: string;
  ship_state: string;
  ship_pincode: string;
  subtotal: number;
  mrp_total: number;
  coupon_code: string | null;
  coupon_discount: number;
  wallet_used: number;
  shipping_fee: number;
  total: number;
  payable: number;
  razorpay_order_id: string | null;
  razorpay_payment_id: string | null;
  shiprocket_order_id: string | null;
  shiprocket_shipment_id: string | null;
  awb: string | null;
  courier: string | null;
  shiprocket_status: string | null;
  shiprocket_error: string | null;
  stock_deducted: boolean;
  admin_note: string | null;
  created_at: string;
  updated_at: string;
}

export interface DbOrderItemRow {
  id: string;
  order_id: string;
  product_id: string | null;
  name: string;
  slug: string | null;
  sku: string | null;
  image: string | null;
  variant: string | null;
  unit_price: number;
  unit_mrp: number;
  qty: number;
}

const STATUS_LABELS: Record<string, string> = {
  pending: 'Pending Payment',
  confirmed: 'Order Confirmed',
  processing: 'Processing',
  shipped: 'Shipped',
  out_for_delivery: 'Out for Delivery',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
  failed: 'Payment Failed',
  refunded: 'Refunded',
};

const PAYMENT_LABELS: Record<string, string> = {
  razorpay: 'Razorpay Online',
  cod: 'Cash on Delivery (COD)',
  wallet: 'VAISHN Wallet',
};

export function formatOrderStatus(status: string): string {
  return STATUS_LABELS[status] ?? status;
}

export function mapOrderToPlacedOrder(order: DbOrderRow, items: DbOrderItemRow[]): PlacedOrder {
  const pmLabel =
    order.payment_method === 'razorpay' && order.razorpay_payment_id
      ? `Razorpay (${order.razorpay_payment_id})`
      : PAYMENT_LABELS[order.payment_method] ?? order.payment_method;

  return {
    id: order.order_no,
    uuid: order.id,
    date: new Date(order.created_at).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
    }),
    items: items.map((it) => ({
      id: it.id,
      productId: it.product_id,
      name: it.name,
      slug: it.slug,
      image: it.image,
      variant: it.variant,
      unitPrice: Number(it.unit_price),
      unitMrp: Number(it.unit_mrp),
      qty: Number(it.qty),
    })),
    subtotal: Number(order.subtotal),
    discount: Number(order.coupon_discount),
    walletUsed: Number(order.wallet_used),
    shipping: Number(order.shipping_fee),
    total: Number(order.total),
    payable: Number(order.payable),
    status: formatOrderStatus(order.status),
    paymentStatus: order.payment_status,
    awb: order.awb,
    carrier: order.courier,
    address: `${order.ship_address}, ${order.ship_city}, ${order.ship_state} - ${order.ship_pincode}`,
    paymentMethod: pmLabel,
    canPayNow:
      order.payment_method === 'razorpay' &&
      order.payment_status !== 'paid' &&
      (order.status === 'pending' || order.status === 'failed'),
  };
}

async function deductOrderStockAndShip(order: DbOrderRow): Promise<DbOrderRow> {
  const supabase = getSupabaseAdmin();

  const { data: itemRows } = await supabase
    .from('order_items')
    .select('*')
    .eq('order_id', order.id);

  const items = (itemRows ?? []) as DbOrderItemRow[];

  if (!order.stock_deducted) {
    const shortfalls: string[] = [];
    for (const item of items) {
      if (!item.product_id) continue;
      const { data: ok } = await supabase.rpc('decrement_stock', {
        p_id: item.product_id,
        p_qty: item.qty,
      });
      if (!ok) {
        shortfalls.push(item.name);
      }
    }

    const noteParts: string[] = [];
    if (order.admin_note) noteParts.push(order.admin_note);
    if (shortfalls.length > 0) {
      noteParts.push(`Stock shortfall: ${shortfalls.join(', ')}`);
    }

    await supabase
      .from('orders')
      .update({
        stock_deducted: true,
        admin_note: noteParts.length > 0 ? noteParts.join(' | ') : null,
        updated_at: new Date().toISOString(),
      })
      .eq('id', order.id);
  }

  // Fetch product weights for Shiprocket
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

  try {
    await createShiprocketShipment(
      order,
      items.map((it) => ({
        name: it.name,
        sku: it.sku,
        qty: it.qty,
        unit_price: it.unit_price,
        weight_grams: it.product_id ? weightMap.get(it.product_id) ?? 100 : 100,
      }))
    );
  } catch (err) {
    console.error('[orders] Shiprocket error:', err);
  }

  const { data: refreshed } = await supabase
    .from('orders')
    .select('*')
    .eq('id', order.id)
    .single();

  return (refreshed as DbOrderRow) ?? order;
}

export async function markOrderPaid(orderId: string, paymentId?: string): Promise<DbOrderRow | null> {
  const supabase = getSupabaseAdmin();
  const { data: existing } = await supabase
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .maybeSingle();

  if (!existing) return null;
  const order = existing as DbOrderRow;

  // Idempotent no-op if already paid
  if (order.payment_status === 'paid') {
    return order;
  }

  const { data: updated, error } = await supabase
    .from('orders')
    .update({
      payment_status: 'paid',
      status: 'confirmed',
      razorpay_payment_id: paymentId ?? order.razorpay_payment_id,
      updated_at: new Date().toISOString(),
    })
    .eq('id', order.id)
    .select('*')
    .single();

  if (error || !updated) {
    throw new Error(error?.message || 'Failed to mark order paid');
  }

  await supabase.from('order_events').insert({
    order_id: order.id,
    status: 'confirmed',
    note: paymentId ? `Payment confirmed (${paymentId})` : 'Order confirmed & paid',
  });

  return deductOrderStockAndShip(updated as DbOrderRow);
}

export async function processCodOrder(orderId: string): Promise<DbOrderRow | null> {
  const supabase = getSupabaseAdmin();
  const { data: existing } = await supabase
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .maybeSingle();

  if (!existing) return null;
  const order = existing as DbOrderRow;

  return deductOrderStockAndShip(order);
}

export async function cancelPendingOrder(
  orderId: string,
  targetStatus: 'cancelled' | 'failed' = 'cancelled',
  note?: string
): Promise<DbOrderRow | null> {
  const supabase = getSupabaseAdmin();
  const { data: existing } = await supabase
    .from('orders')
    .select('*')
    .eq('id', orderId)
    .maybeSingle();

  if (!existing) return null;
  const order = existing as DbOrderRow;

  // Idempotent: do not touch already-paid or already-cancelled/failed orders
  if (order.payment_status === 'paid' || order.status === 'cancelled' || order.status === 'failed') {
    return order;
  }

  const { data: updated } = await supabase
    .from('orders')
    .update({
      status: targetStatus,
      payment_status: targetStatus === 'failed' ? 'failed' : order.payment_status,
      updated_at: new Date().toISOString(),
    })
    .eq('id', order.id)
    .select('*')
    .single();

  if (order.wallet_used > 0 && order.user_id) {
    await supabase.rpc('wallet_credit', {
      p_user: order.user_id,
      p_amount: order.wallet_used,
      p_type: 'refund',
      p_ref: order.order_no,
    });
  }

  if (order.coupon_code && order.coupon_discount > 0) {
    await supabase.rpc('decrement_coupon_usage', {
      p_code: order.coupon_code,
    });
  }

  await supabase.from('order_events').insert({
    order_id: order.id,
    status: targetStatus,
    note: note || (targetStatus === 'failed' ? 'Payment failed' : 'Checkout cancelled by customer'),
  });

  return (updated as DbOrderRow) ?? order;
}
