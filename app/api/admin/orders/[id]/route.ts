import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertAdmin } from '@/lib/admin-auth';
import { DbOrderItemRow, DbOrderRow } from '@/lib/orders';
import { getSupabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const PatchOrderSchema = z.object({
  action: z.enum(['update', 'cancel']).default('update'),
  status: z
    .enum([
      'pending',
      'confirmed',
      'processing',
      'shipped',
      'out_for_delivery',
      'delivered',
      'cancelled',
      'failed',
      'refunded',
    ])
    .optional(),
  adminNote: z.string().optional(),
});

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const auth = await assertAdmin();
  if ('error' in auth) return auth.error;

  const supabase = getSupabaseAdmin();
  const [{ data: order }, { data: items }, { data: events }] = await Promise.all([
    supabase.from('orders').select('*').eq('id', params.id).maybeSingle(),
    supabase.from('order_items').select('*').eq('order_id', params.id),
    supabase.from('order_events').select('*').eq('order_id', params.id).order('created_at', { ascending: true }),
  ]);

  if (!order) {
    return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
  }

  return NextResponse.json({ order, items: items ?? [], events: events ?? [] });
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const auth = await assertAdmin();
  if ('error' in auth) return auth.error;

  try {
    const parsed = PatchOrderSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Invalid order update payload.' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data: existing } = await supabase
      .from('orders')
      .select('*')
      .eq('id', params.id)
      .maybeSingle();

    if (!existing) {
      return NextResponse.json({ error: 'Order not found.' }, { status: 404 });
    }

    const order = existing as DbOrderRow;

    if (parsed.data.action === 'cancel') {
      if (order.status === 'cancelled') {
        return NextResponse.json({ order });
      }

      // 1. Restock items if stock was deducted
      if (order.stock_deducted) {
        const { data: itemRows } = await supabase
          .from('order_items')
          .select('*')
          .eq('order_id', order.id);

        for (const item of (itemRows ?? []) as DbOrderItemRow[]) {
          if (item.product_id) {
            await supabase.rpc('increment_stock', { p_id: item.product_id, p_qty: item.qty });
          }
        }
      }

      // 2. Refund wallet usage if applicable
      if (order.wallet_used > 0 && order.user_id) {
        await supabase.rpc('wallet_credit', {
          p_user: order.user_id,
          p_amount: order.wallet_used,
          p_type: 'refund',
          p_ref: order.order_no,
        });
      }

      // 3. Note manual Razorpay refund needed if paid via Razorpay
      const notes: string[] = [];
      if (order.admin_note) notes.push(order.admin_note);
      if (order.payment_method === 'razorpay' && order.payment_status === 'paid') {
        notes.push(
          `Refund needed for Razorpay payment ${order.razorpay_payment_id || '(check Razorpay dashboard)'} (${order.payable})`
        );
      }

      const { data: updated } = await supabase
        .from('orders')
        .update({
          status: 'cancelled',
          stock_deducted: false,
          admin_note: notes.length > 0 ? notes.join(' | ') : null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', order.id)
        .select('*')
        .single();

      await supabase.from('order_events').insert({
        order_id: order.id,
        status: 'cancelled',
        note: `Order cancelled by admin (${auth.admin.email})`,
      });

      return NextResponse.json({ order: updated });
    }

    // Standard update
    const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
    if (parsed.data.status) updates.status = parsed.data.status;
    if (parsed.data.adminNote !== undefined) updates.admin_note = parsed.data.adminNote;

    const { data: updated, error } = await supabase
      .from('orders')
      .update(updates)
      .eq('id', order.id)
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    if (parsed.data.status && parsed.data.status !== order.status) {
      await supabase.from('order_events').insert({
        order_id: order.id,
        status: parsed.data.status,
        note: `Status updated to ${parsed.data.status} by admin`,
      });
    }

    return NextResponse.json({ order: updated });
  } catch {
    return NextResponse.json({ error: 'Unable to update order.' }, { status: 500 });
  }
}
