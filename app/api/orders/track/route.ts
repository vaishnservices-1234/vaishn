import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { formatOrderStatus, DbOrderItemRow, DbOrderRow } from '@/lib/orders';
import { getTracking } from '@/lib/shiprocket';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const orderNo = (searchParams.get('orderNo') || '').trim().toUpperCase();
  const contact = (searchParams.get('contact') || '').trim();

  if (!orderNo || !contact) {
    return NextResponse.json(
      { error: 'Please enter both your Order ID (or AWB) and the phone/email used on the order.' },
      { status: 400 }
    );
  }

  try {
    const supabase = getSupabaseAdmin();
    // Lookup by order_no or awb
    const { data: orderData, error } = await supabase
      .from('orders')
      .select('*')
      .or(`order_no.eq.${orderNo},awb.eq.${orderNo}`)
      .maybeSingle();

    if (error || !orderData) {
      return NextResponse.json({ error: 'Order not found. Please check your Order ID.' }, { status: 404 });
    }

    const order = orderData as DbOrderRow;
    const contactEmail = contact.toLowerCase();
    const contactDigits = contact.replace(/\D/g, '').slice(-10);
    const orderDigits = (order.customer_phone || '').replace(/\D/g, '').slice(-10);
    const orderEmail = (order.customer_email || '').trim().toLowerCase();

    const phoneMatch = contactDigits.length >= 10 && orderDigits.length >= 10 && contactDigits === orderDigits;
    const emailMatch = Boolean(orderEmail && contactEmail === orderEmail);

    if (!phoneMatch && !emailMatch) {
      return NextResponse.json(
        { error: 'No matching order found for those details.' },
        { status: 404 }
      );
    }

    const [{ data: itemsData }, { data: eventsData }, live] = await Promise.all([
      supabase.from('order_items').select('name, variant, qty, unit_price').eq('order_id', order.id),
      supabase.from('order_events').select('status, note, created_at').eq('order_id', order.id).order('created_at', { ascending: true }),
      order.awb ? getTracking(order.awb) : Promise.resolve(null),
    ]);

    const events = (eventsData ?? []) as Array<{ status: string; note: string | null; created_at: string }>;
    const eventSteps = events.map((ev, idx) => ({
      title: ev.note || formatOrderStatus(ev.status),
      time: new Date(ev.created_at).toLocaleString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      }),
      done: true,
      current: !live && idx === events.length - 1,
    }));

    const steps = live && live.steps.length > 0 ? live.steps : eventSteps;

    const canPayNow =
      order.payment_method === 'razorpay' &&
      order.payment_status !== 'paid' &&
      (order.status === 'pending' || order.status === 'failed');

    return NextResponse.json({
      id: order.order_no,
      awb: order.awb,
      carrier: live?.courier || order.courier || null,
      status: live?.status || formatOrderStatus(order.status),
      payable: Number(order.payable),
      canPayNow,
      eta: live?.eta || null,
      destination: `${order.ship_city}, ${order.ship_state}`,
      items: ((itemsData ?? []) as Partial<DbOrderItemRow>[]).map((i) => ({
        name: i.name,
        variant: i.variant,
        qty: i.qty,
        unitPrice: i.unit_price,
      })),
      steps,
    });
  } catch {
    return NextResponse.json({ error: 'Unable to fetch tracking details right now.' }, { status: 500 });
  }
}
