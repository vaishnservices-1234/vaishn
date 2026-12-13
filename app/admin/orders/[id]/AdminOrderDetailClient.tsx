'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, Truck, XCircle } from 'lucide-react';
import { formatPrice } from '@/lib/data';
import { DbOrderItemRow, DbOrderRow, formatOrderStatus } from '@/lib/orders';
import { useAdminUi } from '@/components/admin/AdminShell';

interface OrderEventRow {
  id: string;
  status: string;
  note: string | null;
  created_at: string;
}

export default function AdminOrderDetailClient({
  initialOrder,
  items,
  initialEvents,
}: {
  initialOrder: DbOrderRow;
  items: DbOrderItemRow[];
  initialEvents: OrderEventRow[];
}) {
  const router = useRouter();
  const { toast, confirm } = useAdminUi();
  const [order, setOrder] = useState<DbOrderRow>(initialOrder);
  const [events] = useState<OrderEventRow[]>(initialEvents);
  const [status, setStatus] = useState(order.status);
  const [adminNote, setAdminNote] = useState(order.admin_note ?? '');
  const [saving, setSaving] = useState(false);
  const [shippingBusy, setShippingBusy] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'update', status, adminNote }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Update failed');
      setOrder(data.order);
      toast('Order updated');
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to update order', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleShip = async () => {
    setShippingBusy(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}/ship`, { method: 'POST' });
      const data = await res.json();
      if (data.order) setOrder(data.order);
      if (!res.ok) {
        throw new Error(data?.error || 'Shiprocket shipment creation failed');
      }
      toast('Shiprocket shipment created!');
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Shiprocket error', 'error');
    } finally {
      setShippingBusy(false);
    }
  };

  const handleCancel = async () => {
    const ok = await confirm({
      title: 'Cancel Order',
      message: `Cancel ${order.order_no}? This will restock deducted items and refund any VAISHN Wallet balance used.`,
      confirmLabel: 'Cancel Order',
      danger: true,
    });
    if (!ok) return;

    setSaving(true);
    try {
      const res = await fetch(`/api/admin/orders/${order.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'cancel' }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Cancel failed');
      setOrder(data.order);
      setStatus(data.order.status);
      setAdminNote(data.order.admin_note ?? '');
      toast('Order cancelled');
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to cancel order', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <Link href="/admin/orders" className="inline-flex items-center gap-1.5 text-xs font-semibold text-burgundy hover:underline mb-2">
            <ArrowLeft size={14} /> Back to Orders
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-burgundy">
            Order <span className="font-mono">{order.order_no}</span>
          </h1>
          <p className="text-xs text-charcoal/60">
            Placed on {new Date(order.created_at).toLocaleString('en-IN')}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={shippingBusy || order.status === 'cancelled'}
            onClick={() => void handleShip()}
            className="btn-burgundy !py-2.5 !px-4 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
          >
            <Truck size={14} />
            {shippingBusy
              ? 'Creating Shipment...'
              : order.shiprocket_shipment_id
              ? 'Retry Shiprocket'
              : 'Create Shiprocket Shipment'}
          </button>
          {order.status !== 'cancelled' && (
            <button
              type="button"
              disabled={saving}
              onClick={() => void handleCancel()}
              className="rounded-xl border border-red-300 bg-white px-4 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 inline-flex items-center gap-1.5 disabled:opacity-50"
            >
              <XCircle size={14} /> Cancel Order
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Items, Totals, Timeline */}
        <div className="lg:col-span-8 space-y-6">
          <div className="rounded-2xl border border-gold/25 bg-white p-5 shadow-sm">
            <h2 className="font-display text-xl font-semibold text-burgundy mb-4">Items ({items.length})</h2>
            <div className="divide-y divide-gold/15 text-xs">
              {items.map((it) => (
                <div key={it.id} className="flex items-center justify-between gap-4 py-3">
                  <div>
                    <p className="font-semibold text-charcoal">{it.name}</p>
                    <p className="text-charcoal/55">
                      {it.sku ? `SKU: ${it.sku} · ` : ''}Variant: {it.variant || '—'} · Qty: {it.qty}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-burgundy">{formatPrice(it.unit_price * it.qty)}</p>
                    <p className="text-charcoal/45 line-through">{formatPrice(it.unit_mrp * it.qty)}</p>
                  </div>
                </div>
              ))}
            </div>

            <div className="mt-4 border-t border-gold/20 pt-4 space-y-1.5 text-xs">
              <div className="flex justify-between">
                <span className="text-charcoal/65">Subtotal</span>
                <span>{formatPrice(order.subtotal)}</span>
              </div>
              {order.coupon_discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Coupon ({order.coupon_code})</span>
                  <span>− {formatPrice(order.coupon_discount)}</span>
                </div>
              )}
              <div className="flex justify-between">
                <span className="text-charcoal/65">Shipping</span>
                <span>{order.shipping_fee ? formatPrice(order.shipping_fee) : 'Free'}</span>
              </div>
              <div className="flex justify-between font-semibold">
                <span>Order Total</span>
                <span>{formatPrice(order.total)}</span>
              </div>
              {order.wallet_used > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <span>Wallet Used</span>
                  <span>− {formatPrice(order.wallet_used)}</span>
                </div>
              )}
              <div className="flex justify-between border-t border-gold/20 pt-2 text-sm font-bold text-burgundy">
                <span>Payable ({order.payment_method.toUpperCase()} · {order.payment_status})</span>
                <span>{formatPrice(order.payable)}</span>
              </div>
            </div>
          </div>

          {/* Timeline */}
          <div className="rounded-2xl border border-gold/25 bg-white p-5 shadow-sm">
            <h2 className="font-display text-xl font-semibold text-burgundy mb-4">Order Event Timeline</h2>
            {events.length === 0 ? (
              <p className="text-xs text-charcoal/60">No events recorded yet.</p>
            ) : (
              <ul className="space-y-3 text-xs">
                {events.map((ev) => (
                  <li key={ev.id} className="flex items-start justify-between gap-4 border-l-2 border-gold pl-3 py-1">
                    <div>
                      <p className="font-semibold text-charcoal">{ev.note || formatOrderStatus(ev.status)}</p>
                      <p className="text-[11px] text-charcoal/50 uppercase">{ev.status}</p>
                    </div>
                    <span className="shrink-0 text-[11px] text-charcoal/55">
                      {new Date(ev.created_at).toLocaleString('en-IN')}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>

        {/* Right: Customer, Payment, Shiprocket & Actions */}
        <div className="lg:col-span-4 space-y-6">
          <div className="rounded-2xl border border-gold/25 bg-white p-5 shadow-sm space-y-3 text-xs">
            <h2 className="font-display text-xl font-semibold text-burgundy">Customer &amp; Shipping</h2>
            <div>
              <p className="font-semibold text-charcoal">{order.customer_name}</p>
              <p className="text-charcoal/70">{order.customer_phone}</p>
              {order.customer_email && <p className="text-charcoal/70">{order.customer_email}</p>}
            </div>
            <div className="border-t border-gold/15 pt-3">
              <p className="text-charcoal/55 uppercase text-[10px] font-semibold">Address</p>
              <p className="mt-1 text-charcoal">
                {order.ship_address}, {order.ship_city}, {order.ship_state} - {order.ship_pincode}
              </p>
            </div>
          </div>

          <div className="rounded-2xl border border-gold/25 bg-white p-5 shadow-sm space-y-2 text-xs">
            <h2 className="font-display text-xl font-semibold text-burgundy">Payment &amp; Logistics</h2>
            <p><span className="text-charcoal/55">Razorpay Order:</span> <span className="font-mono">{order.razorpay_order_id || '—'}</span></p>
            <p><span className="text-charcoal/55">Razorpay Payment:</span> <span className="font-mono">{order.razorpay_payment_id || '—'}</span></p>
            <p><span className="text-charcoal/55">Shiprocket Order:</span> <span className="font-mono">{order.shiprocket_order_id || '—'}</span></p>
            <p><span className="text-charcoal/55">Shipment ID:</span> <span className="font-mono">{order.shiprocket_shipment_id || '—'}</span></p>
            <p><span className="text-charcoal/55">AWB:</span> <span className="font-mono font-semibold text-burgundy">{order.awb || '—'}</span></p>
            <p><span className="text-charcoal/55">Courier:</span> {order.courier || '—'}</p>
            <p><span className="text-charcoal/55">SR Status:</span> {order.shiprocket_status || '—'}</p>
            {order.shiprocket_error && (
              <div className="mt-2 rounded-xl border border-red-200 bg-red-50 p-2.5 text-red-800">
                <strong>Shiprocket Error:</strong> {order.shiprocket_error}
              </div>
            )}
          </div>

          <form onSubmit={handleSave} className="rounded-2xl border border-gold/25 bg-white p-5 shadow-sm space-y-4 text-xs">
            <h2 className="font-display text-xl font-semibold text-burgundy">Admin Controls</h2>
            <div>
              <label className="block font-semibold mb-1">Order Status</label>
              <select
                value={status}
                onChange={(e) => setStatus(e.target.value)}
                className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-xs outline-none focus:border-burgundy"
              >
                <option value="pending">Pending Payment</option>
                <option value="confirmed">Confirmed</option>
                <option value="processing">Processing</option>
                <option value="shipped">Shipped</option>
                <option value="out_for_delivery">Out for Delivery</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
                <option value="failed">Failed</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
            <div>
              <label className="block font-semibold mb-1">Admin Note</label>
              <textarea
                rows={3}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="Internal notes, refund status, stock shortfall..."
                className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-xs outline-none focus:border-burgundy"
              />
            </div>
            <button
              type="submit"
              disabled={saving}
              className="btn-burgundy w-full !py-2.5 text-xs font-semibold disabled:opacity-50"
            >
              {saving ? 'Saving...' : 'Save Changes'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
}
