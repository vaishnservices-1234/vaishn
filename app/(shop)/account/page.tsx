'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Check, CreditCard, LogOut, Package, ShieldCheck, User, Wallet } from 'lucide-react';
import { formatPrice } from '@/lib/data';
import { useStore } from '@/lib/store';
import { payForPendingOrder } from '@/lib/razorpay-client';

export default function AccountPage() {
  const router = useRouter();
  const { user, authLoading, updateProfile, logout, orders, walletBalance, refreshAccountData } = useStore();
  const [payingOrder, setPayingOrder] = useState<string | null>(null);

  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [pincode, setPincode] = useState('');
  const [saving, setSaving] = useState(false);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!authLoading && !user) {
      router.replace('/auth?next=/account');
    }
  }, [authLoading, user, router]);

  useEffect(() => {
    if (user) {
      setName(user.name || '');
      setPhone(user.phone || '');
      setAddress(user.address || '');
      setCity(user.city || '');
      setPincode(user.pincode || '');
    }
  }, [user]);

  if (authLoading || !user) {
    return <div className="container-x py-20 text-center text-sm text-charcoal/60">Loading your account...</div>;
  }

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedMsg(null);
    setErrorMsg(null);
    const res = await updateProfile({ name, phone, address, city, pincode });
    setSaving(false);
    if (res.ok) {
      setSavedMsg('Your profile details have been updated.');
    } else {
      setErrorMsg(res.error || 'Could not update profile.');
    }
  };

  const handleLogout = async () => {
    await logout();
    router.push('/');
  };

  return (
    <div className="container-x py-10 md:py-16">
      <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-gold/25 pb-6">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">My Account</p>
          <h1 className="mt-1 font-display text-4xl font-semibold text-burgundy md:text-5xl">
            Welcome, {user.name}
          </h1>
          <p className="mt-1 text-sm text-charcoal/65">{user.email}</p>
        </div>

        <button
          onClick={handleLogout}
          className="inline-flex items-center gap-2 rounded-xl border border-charcoal/20 bg-white px-4 py-2.5 text-xs font-semibold text-charcoal transition hover:border-red-200 hover:bg-red-50 hover:text-red-700"
        >
          <LogOut size={15} /> Sign Out
        </button>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Profile & Address Form */}
        <div className="rounded-2xl border border-gold/25 bg-white p-6 shadow-sm lg:col-span-2">
          <div className="mb-5 flex items-center gap-2.5">
            <User size={18} className="text-burgundy" />
            <h2 className="font-display text-2xl font-semibold text-burgundy">Profile &amp; Delivery Address</h2>
          </div>

          {savedMsg && (
            <div className="mb-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-medium text-emerald-800">
              <Check size={15} /> {savedMsg}
            </div>
          )}
          {errorMsg && (
            <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {errorMsg}
            </div>
          )}

          <form onSubmit={handleSave} className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className="text-xs font-semibold text-charcoal/75">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="mt-1 w-full rounded-lg border border-gold/40 px-3 py-2.5 text-sm outline-none focus:border-burgundy"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-charcoal/75">Mobile Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="mt-1 w-full rounded-lg border border-gold/40 px-3 py-2.5 text-sm outline-none focus:border-burgundy"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-charcoal/75">Email Address</label>
              <input
                type="email"
                disabled
                value={user.email}
                className="mt-1 w-full rounded-lg border border-gold/20 bg-ivory px-3 py-2.5 text-sm text-charcoal/60 outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="text-xs font-semibold text-charcoal/75">Street Address</label>
              <input
                type="text"
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="House no., street, landmark"
                className="mt-1 w-full rounded-lg border border-gold/40 px-3 py-2.5 text-sm outline-none focus:border-burgundy"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-charcoal/75">City</label>
              <input
                type="text"
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="e.g. Mumbai"
                className="mt-1 w-full rounded-lg border border-gold/40 px-3 py-2.5 text-sm outline-none focus:border-burgundy"
              />
            </div>

            <div>
              <label className="text-xs font-semibold text-charcoal/75">PIN Code</label>
              <input
                type="text"
                value={pincode}
                onChange={(e) => setPincode(e.target.value)}
                placeholder="e.g. 400001"
                className="mt-1 w-full rounded-lg border border-gold/40 px-3 py-2.5 text-sm outline-none focus:border-burgundy"
              />
            </div>

            <div className="sm:col-span-2 pt-2">
              <button
                type="submit"
                disabled={saving}
                className="btn-burgundy !px-8 !py-3 text-xs font-semibold uppercase tracking-wider disabled:opacity-60"
              >
                {saving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>
        </div>

        {/* Summary Sidebar */}
        <div className="space-y-5">
          <div className="rounded-2xl border border-gold/25 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2 text-burgundy">
                <Wallet size={18} />
                <h3 className="font-display text-xl font-semibold">VAISHN Wallet</h3>
              </div>
              <span className="rounded-full bg-[#FAF6F0] px-3 py-1 text-sm font-bold text-gold-dark">
                {formatPrice(walletBalance)}
              </span>
            </div>
            <p className="mt-2 text-xs text-charcoal/65">
              Store credit from returns and gift vouchers can be redeemed at checkout.
            </p>
          </div>

          <div className="rounded-2xl border border-gold/25 bg-white p-6 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <div className="flex items-center gap-2 text-burgundy">
                <Package size={18} />
                <h3 className="font-display text-xl font-semibold">Recent Orders</h3>
              </div>
              <span className="text-xs font-semibold text-charcoal/60">{orders.length} total</span>
            </div>
            <div className="space-y-3">
              {orders.slice(0, 3).map((o) => (
                <div key={o.id} className="rounded-xl border border-gold/20 bg-[#FAF6F0]/60 p-3 text-xs space-y-2">
                  <Link href={`/track?orderNo=${encodeURIComponent(o.id)}`} className="block hover:text-burgundy">
                    <div className="flex items-center justify-between font-semibold text-charcoal">
                      <span>#{o.id}</span>
                      <span className="text-burgundy">{formatPrice(o.total)}</span>
                    </div>
                    <p className="mt-1 text-charcoal/65">
                      {o.date} · {o.status}
                    </p>
                  </Link>
                  {o.canPayNow && (
                    <button
                      type="button"
                      disabled={payingOrder === o.id}
                      onClick={() => {
                        setPayingOrder(o.id);
                        void payForPendingOrder({
                          orderNo: o.id,
                          onSuccess: () => void refreshAccountData(),
                          onError: (msg) => setErrorMsg(msg),
                          onFinally: () => setPayingOrder(null),
                        });
                      }}
                      className="btn-burgundy w-full !py-2 !min-h-[36px] text-[11px] font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
                    >
                      <CreditCard size={13} />
                      {payingOrder === o.id ? 'Opening Razorpay...' : `Pay Now · ${formatPrice(o.payable)}`}
                    </button>
                  )}
                </div>
              ))}
            </div>
            <Link
              href="/track"
              className="mt-4 inline-block text-xs font-semibold text-burgundy underline underline-offset-4"
            >
              Track an order
            </Link>
          </div>

          <div className="flex items-center gap-2.5 rounded-2xl border border-gold/25 bg-[#FAF6F0] p-4 text-xs text-charcoal/75">
            <ShieldCheck size={18} className="shrink-0 text-gold-dark" />
            <span>Your account is protected with HTTP-only signed session cookies.</span>
          </div>
        </div>
      </div>
    </div>
  );
}
