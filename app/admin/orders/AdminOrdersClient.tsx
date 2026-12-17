'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Search } from 'lucide-react';
import { formatPrice } from '@/lib/data';
import { DbOrderRow, formatOrderStatus } from '@/lib/orders';

export default function AdminOrdersClient({ initialOrders }: { initialOrders: DbOrderRow[] }) {
  const [q, setQ] = useState('');
  const [status, setStatus] = useState('');
  const [paymentStatus, setPaymentStatus] = useState('');

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return initialOrders.filter((o) => {
      if (status && o.status !== status) return false;
      if (paymentStatus && o.payment_status !== paymentStatus) return false;
      if (
        term &&
        !`${o.order_no} ${o.customer_name} ${o.customer_phone} ${o.awb ?? ''}`.toLowerCase().includes(term)
      ) {
        return false;
      }
      return true;
    });
  }, [initialOrders, q, status, paymentStatus]);

  return (
    <div className="space-y-5">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">Fulfillment</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-burgundy">
          Orders ({filtered.length})
        </h1>
      </div>

      {/* Filters */}
      <div className="rounded-2xl border border-gold/25 bg-white p-4 shadow-sm">
        <div className="grid gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-charcoal/40" />
            <input
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Search order no, phone, name, AWB..."
              className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 pl-9 pr-3 py-2 text-xs outline-none focus:border-burgundy"
            />
          </div>
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value)}
            className="rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-xs outline-none focus:border-burgundy"
          >
            <option value="">All Order Statuses</option>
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
          <select
            value={paymentStatus}
            onChange={(e) => setPaymentStatus(e.target.value)}
            className="rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-xs outline-none focus:border-burgundy"
          >
            <option value="">All Payment Statuses</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
            <option value="failed">Failed</option>
            <option value="refunded">Refunded</option>
          </select>
        </div>
      </div>

      {/* Mobile Order Cards + Desktop Table */}
      <div className="rounded-2xl border border-gold/25 bg-white shadow-sm overflow-hidden">
        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-gold/15">
          {filtered.length === 0 ? (
            <p className="py-12 text-center text-xs text-charcoal/60">No orders match your filters.</p>
          ) : (
            filtered.map((o) => (
              <Link
                key={o.id}
                href={`/admin/orders/${o.id}`}
                className="block p-4 space-y-2 text-xs hover:bg-[#FAF6F0]/40"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-mono font-bold text-sm text-burgundy">{o.order_no}</span>
                  <span className="font-bold text-sm text-charcoal">{formatPrice(o.total)}</span>
                </div>
                <div className="flex items-center justify-between gap-2 text-charcoal/70">
                  <span className="font-medium truncate">
                    {o.customer_name} · {o.customer_phone}
                  </span>
                  <span className="shrink-0 text-[11px] text-charcoal/55">
                    {new Date(o.created_at).toLocaleDateString('en-IN', {
                      day: 'numeric',
                      month: 'short',
                    })}
                  </span>
                </div>
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="rounded-full bg-[#FAF6F0] border border-gold/25 px-2.5 py-0.5 text-[11px] font-semibold">
                    {formatOrderStatus(o.status)}
                  </span>
                  <span className="capitalize text-[11px]">
                    {o.payment_method} ·{' '}
                    <strong className={o.payment_status === 'paid' ? 'text-emerald-700' : 'text-amber-800'}>
                      {o.payment_status}
                    </strong>
                  </span>
                </div>
              </Link>
            ))
          )}
        </div>

        {/* Desktop Table */}
        <div className="hidden md:block overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-gold/20 bg-[#FAF6F0]/70 text-charcoal/60 uppercase">
              <tr>
                <th className="py-3 pl-4 pr-3">Order</th>
                <th className="py-3 px-3">Date</th>
                <th className="py-3 px-3">Customer</th>
                <th className="py-3 px-3">Total / Payable</th>
                <th className="py-3 px-3">Payment</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 pl-3 pr-4">AWB</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/15">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-charcoal/60">
                    No orders match your filters.
                  </td>
                </tr>
              ) : (
                filtered.map((o) => (
                  <tr key={o.id} className="hover:bg-[#FAF6F0]/40">
                    <td className="py-3 pl-4 pr-3 font-mono font-bold text-burgundy">
                      <Link href={`/admin/orders/${o.id}`} className="hover:underline">
                        {o.order_no}
                      </Link>
                    </td>
                    <td className="py-3 px-3 text-charcoal/65">
                      {new Date(o.created_at).toLocaleDateString('en-IN', {
                        day: 'numeric',
                        month: 'short',
                        year: 'numeric',
                      })}
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-semibold text-charcoal">{o.customer_name}</p>
                      <p className="text-[11px] text-charcoal/55">{o.customer_phone}</p>
                    </td>
                    <td className="py-3 px-3">
                      <p className="font-bold text-burgundy">{formatPrice(o.total)}</p>
                      <p className="text-[11px] text-charcoal/55">Payable: {formatPrice(o.payable)}</p>
                    </td>
                    <td className="py-3 px-3 capitalize">
                      <span className="font-medium">{o.payment_method}</span> ·{' '}
                      <span
                        className={`font-semibold ${
                          o.payment_status === 'paid' ? 'text-emerald-700' : 'text-amber-800'
                        }`}
                      >
                        {o.payment_status}
                      </span>
                    </td>
                    <td className="py-3 px-3">
                      <span className="rounded-full bg-[#FAF6F0] border border-gold/25 px-2.5 py-0.5 text-[11px] font-semibold">
                        {formatOrderStatus(o.status)}
                      </span>
                    </td>
                    <td className="py-3 pl-3 pr-4 font-mono text-[11px] text-charcoal/70">
                      {o.awb || '—'}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
