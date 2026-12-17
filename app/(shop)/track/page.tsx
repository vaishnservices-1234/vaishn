'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { Search, Truck, CheckCircle2, ShieldCheck, CreditCard } from 'lucide-react';
import { useStore } from '@/lib/store';
import { formatPrice } from '@/lib/data';
import { payForPendingOrder } from '@/lib/razorpay-client';

interface TrackResult {
  id: string;
  awb: string | null;
  carrier: string | null;
  status: string;
  payable?: number;
  canPayNow?: boolean;
  eta: string | null;
  destination: string;
  items?: { name: string; variant: string | null; qty: number; unitPrice: number }[];
  steps: { title: string; time: string; done: boolean; current?: boolean }[];
}

function TrackOrderInner() {
  const searchParams = useSearchParams();
  const { user, orders, refreshAccountData } = useStore();

  const [query, setQuery] = useState('');
  const [contact, setContact] = useState('');
  const [loading, setLoading] = useState(false);
  const [paying, setPaying] = useState(false);
  const [payMsg, setPayMsg] = useState<string | null>(null);
  const [result, setResult] = useState<TrackResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const o = searchParams.get('orderNo');
    if (o) setQuery(o);
  }, [searchParams]);

  useEffect(() => {
    if (user && !contact) {
      setContact(user.phone || user.email || '');
    }
  }, [user, contact]);

  const fetchTracking = async (orderNo: string, contactValue: string) => {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const qs = new URLSearchParams({
        orderNo: orderNo.trim(),
        contact: contactValue.trim(),
      });
      const res = await fetch(`/api/orders/track?${qs.toString()}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok) {
        setError(data?.error || 'Order not found.');
      } else {
        setResult(data as TrackResult);
      }
    } catch {
      setError('Unable to fetch tracking details right now.');
    } finally {
      setLoading(false);
    }
  };

  const handleTrack = (e: React.FormEvent) => {
    e.preventDefault();
    if (!query.trim() || !contact.trim()) return;
    void fetchTracking(query, contact);
  };

  return (
    <div className="bg-[#FAF6F0] min-h-screen py-10 md:py-16 text-charcoal">
      <div className="container-x max-w-3xl">
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-charcoal/60">
          <Link href="/" className="hover:text-burgundy transition">Home</Link>
          <span className="mx-1.5">/</span>
          <span className="font-semibold text-charcoal">Track Package</span>
        </nav>

        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 rounded-full border border-gold/40 bg-white px-4 py-1 text-xs font-semibold uppercase tracking-wider text-burgundy shadow-sm mb-3">
            <Truck size={14} className="text-gold" />
            Live Logistics via Shiprocket
          </div>
          <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-semibold text-burgundy">
            Track Your Order
          </h1>
          <p className="mt-2 text-sm text-charcoal/70 max-w-md mx-auto">
            Enter your Order ID (or Shiprocket AWB) along with the phone or email used on the order.
          </p>
        </div>

        {/* Logged-in quick order selector */}
        {user && orders.length > 0 && (
          <div className="mb-6 rounded-2xl border border-gold/25 bg-white p-4 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-gold-dark mb-2.5">
              Your Recent Orders
            </p>
            <div className="flex flex-wrap gap-2">
              {orders.slice(0, 5).map((o) => (
                <button
                  key={o.id}
                  type="button"
                  onClick={() => {
                    const c = user.phone || user.email;
                    setQuery(o.id);
                    setContact(c);
                    void fetchTracking(o.id, c);
                  }}
                  className="rounded-xl border border-gold/30 bg-[#FAF6F0] px-3 py-1.5 text-xs font-medium text-charcoal hover:border-burgundy hover:text-burgundy transition"
                >
                  <span className="font-mono font-semibold">{o.id}</span> · {o.status}
                </button>
              ))}
            </div>
          </div>
        )}

        {/* Tracking Search Card */}
        <div className="rounded-3xl border border-gold/25 bg-white p-6 md:p-8 shadow-sm mb-8">
          <form onSubmit={handleTrack} className="space-y-3">
            <div className="grid gap-3 sm:grid-cols-2">
              <div className="relative">
                <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-charcoal/40" />
                <input
                  type="text"
                  autoCapitalize="characters"
                  autoCorrect="off"
                  value={query}
                  onChange={(e) => setQuery(e.target.value)}
                  placeholder="Order ID (e.g. VSH-100001) or AWB"
                  required
                  className="w-full rounded-2xl border border-gold/30 bg-[#FAF6F0]/60 pl-11 pr-4 py-3.5 text-sm text-charcoal outline-none focus:border-burgundy focus:bg-white transition"
                />
              </div>
              <input
                type="text"
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder="Phone or email used on the order"
                required
                className="w-full rounded-2xl border border-gold/30 bg-[#FAF6F0]/60 px-4 py-3.5 text-sm text-charcoal outline-none focus:border-burgundy focus:bg-white transition"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="btn-burgundy w-full !py-3.5 text-sm font-semibold disabled:opacity-50"
            >
              {loading ? 'Searching...' : 'Track Package'}
            </button>
          </form>

          {error && (
            <div className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}
        </div>

        {/* Tracking Result View */}
        {result && (
          <div className="rounded-3xl border border-gold/25 bg-white p-6 md:p-8 shadow-md space-y-6 animate-in fade-in duration-300">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-gold/20 pb-5">
              <div>
                <span className="text-xs uppercase tracking-wider text-gold-dark font-semibold">
                  Order Reference
                </span>
                <p className="font-display text-2xl font-bold text-burgundy">{result.id}</p>
                <p className="text-xs text-charcoal/60 mt-0.5">
                  {result.awb ? (
                    <>
                      AWB: <span className="font-mono text-charcoal">{result.awb}</span>
                    </>
                  ) : (
                    'Tracking number will be shared once your order is dispatched'
                  )}
                </p>
              </div>
              <div className="text-right">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-3 py-1 text-xs font-semibold text-emerald-800">
                  <CheckCircle2 size={13} /> {result.status}
                </span>
                {result.eta && (
                  <p className="text-xs text-charcoal/60 mt-1">
                    Est. Delivery: <strong className="text-charcoal">{result.eta}</strong>
                  </p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 rounded-2xl bg-[#FAF6F0] p-4 text-xs">
              <div>
                <span className="text-charcoal/50">Courier Partner</span>
                <p className="font-semibold text-charcoal mt-0.5">{result.carrier || 'To be assigned'}</p>
              </div>
              <div>
                <span className="text-charcoal/50">Delivery Destination</span>
                <p className="font-semibold text-charcoal mt-0.5">{result.destination}</p>
              </div>
            </div>

            {result.canPayNow && (
              <div className="rounded-2xl border border-gold/40 bg-[#FFFDF9] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="text-xs">
                  <p className="font-bold text-burgundy">Payment Pending</p>
                  <p className="text-charcoal/70 mt-0.5">
                    Complete your Razorpay payment of{' '}
                    <strong>{formatPrice(result.payable ?? 0)}</strong> to confirm &amp; dispatch this order.
                  </p>
                  {payMsg && <p className="mt-1 text-red-700 font-medium">{payMsg}</p>}
                </div>
                <button
                  type="button"
                  disabled={paying}
                  onClick={() => {
                    setPaying(true);
                    setPayMsg(null);
                    void payForPendingOrder({
                      orderNo: result.id,
                      contact,
                      onSuccess: () => {
                        if (user) void refreshAccountData();
                        void fetchTracking(result.id, contact || user?.phone || user?.email || '');
                      },
                      onError: (msg) => setPayMsg(msg),
                      onFinally: () => setPaying(false),
                    });
                  }}
                  className="btn-burgundy shrink-0 !px-5 !py-2.5 text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50"
                >
                  <CreditCard size={14} />
                  {paying ? 'Opening Razorpay...' : `Pay Now · ${formatPrice(result.payable ?? 0)}`}
                </button>
              </div>
            )}

            {result.items && result.items.length > 0 && (
              <div className="rounded-2xl border border-gold/15 p-4 text-xs space-y-2">
                <p className="font-semibold text-burgundy uppercase tracking-wider text-[11px]">Items in Order</p>
                {result.items.map((it, idx) => (
                  <div key={idx} className="flex justify-between text-charcoal/80">
                    <span>
                      {it.name} {it.variant ? `(${it.variant})` : ''} × {it.qty}
                    </span>
                    <span className="font-semibold">{formatPrice(it.unitPrice * it.qty)}</span>
                  </div>
                ))}
              </div>
            )}

            {/* Timeline Steps */}
            {result.steps.length > 0 && (
              <div>
                <h3 className="font-display text-lg font-semibold text-burgundy mb-4">Shipment Journey</h3>
                <div className="relative pl-6 space-y-6 before:absolute before:left-2.5 before:top-2 before:bottom-2 before:w-0.5 before:bg-gold/30">
                  {result.steps.map((step, idx) => (
                    <div key={idx} className="relative flex items-start gap-4">
                      <span
                        className={`absolute -left-6 top-1 grid h-5 w-5 place-items-center rounded-full text-white text-[10px] ${
                          step.done ? 'bg-burgundy ring-4 ring-[#FAF6F0]' : 'bg-charcoal/20 ring-4 ring-white'
                        }`}
                      >
                        {step.done ? <CheckCircle2 size={12} /> : idx + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className={`text-sm font-semibold ${step.done ? 'text-charcoal' : 'text-charcoal/40'}`}>
                          {step.title}
                          {step.current && (
                            <span className="ml-2 rounded-full bg-gold/20 px-2 py-0.5 text-[10px] font-bold text-gold-dark">
                              Current Status
                            </span>
                          )}
                        </p>
                        {step.time && <p className="text-xs text-charcoal/50 mt-0.5">{step.time}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div className="rounded-2xl border border-gold/20 bg-amber-50/50 p-4 text-xs text-amber-900 flex items-start gap-3">
              <ShieldCheck size={18} className="text-gold-dark shrink-0 mt-0.5" />
              <div>
                <strong>Remember:</strong> In accordance with our store policy, please take a continuous 360° unboxing video before breaking the outer seal for any transit claim verification.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

export default function TrackOrderPage() {
  return (
    <Suspense fallback={<div className="container-x py-20 text-center text-sm text-charcoal/60">Loading tracking...</div>}>
      <TrackOrderInner />
    </Suspense>
  );
}
