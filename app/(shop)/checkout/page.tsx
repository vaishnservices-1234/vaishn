'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import {
  ShieldCheck,
  Truck,
  CheckCircle2,
  Sparkles,
  ShoppingBag,
  Tag,
  Wallet,
  AlertTriangle,
} from 'lucide-react';
import { useStore, PlacedOrder } from '@/lib/store';
import { formatPrice } from '@/lib/data';
import ProductImage from '@/components/ProductImage';

export default function CheckoutPage() {
  const {
    lines,
    hasUnavailable,
    subtotal,
    mrpTotal,
    productSavings,
    couponDiscount,
    shipping,
    total,
    coupon,
    applyCoupon,
    removeCoupon,
    clearCart,
    user,
    walletBalance,
    refreshAccountData,
  } = useStore();

  // Contact & Delivery form (pre-filled from logged-in user profile only)
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [pincode, setPincode] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState('');
  const [state, setState] = useState('');

  // Pincode serviceability & ETA
  const [pinStatus, setPinStatus] = useState<{
    checking: boolean;
    serviceable: boolean;
    codAvailable: boolean;
    eta: string | null;
    msg?: string;
  }>({ checking: false, serviceable: true, codAvailable: true, eta: null });

  // Coupon
  const [couponInput, setCouponInput] = useState('');
  const [couponError, setCouponError] = useState<string | null>(null);
  const [applyingCoupon, setApplyingCoupon] = useState(false);

  // Wallet deduction toggle (logged-in users only)
  const [useWallet, setUseWallet] = useState(false);

  // Payment method
  const [paymentMethod, setPaymentMethod] = useState<'razorpay' | 'cod'>('razorpay');
  const [paymentError, setPaymentError] = useState<string | null>(null);

  // Terms agreement
  const [agreed, setAgreed] = useState(true);

  // State for placed order
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedOrder, setConfirmedOrder] = useState<PlacedOrder | null>(null);

  useEffect(() => {
    if (user) {
      setName((prev) => prev || user.name || '');
      setPhone((prev) => prev || user.phone || '');
      setEmail((prev) => prev || user.email || '');
      if (user.address) setAddress((prev) => prev || user.address || '');
      if (user.city) setCity((prev) => prev || user.city || '');
      if (user.state) setState((prev) => prev || user.state || '');
      if (user.pincode) setPincode((prev) => prev || user.pincode || '');
    }
  }, [user]);

  const checkPincode = async (clean: string) => {
    setPinStatus((s) => ({ ...s, checking: true, msg: undefined }));
    try {
      const weightKg = Math.max(
        0.1,
        lines.reduce((s, l) => s + (l.product.weightGrams || 100) * l.qty, 0) / 1000
      );
      const res = await fetch(`/api/shipping/pincode?pin=${clean}&cod=1&weight=${weightKg.toFixed(2)}`, {
        cache: 'no-store',
      });
      const data = await res.json();
      if (!res.ok) {
        setPinStatus({
          checking: false,
          serviceable: true,
          codAvailable: true,
          eta: null,
          msg: data?.error,
        });
        return;
      }
      if (data.city) setCity(data.city);
      if (data.state) setState(data.state);

      const codOk = data.codAvailable !== false;
      if (!codOk && paymentMethod === 'cod') {
        setPaymentMethod('razorpay');
      }

      const etaText = data.etaDate
        ? data.etaDate
        : data.etaDays
        ? `In ${data.etaDays} Business Days`
        : null;

      setPinStatus({
        checking: false,
        serviceable: data.serviceable !== false,
        codAvailable: codOk,
        eta: etaText,
        msg:
          data.serviceable === false
            ? 'Delivery is currently unavailable at this pincode.'
            : !codOk
            ? 'COD unavailable at this pincode — prepaid online payment available.'
            : etaText
            ? `Estimated delivery: ${etaText}`
            : undefined,
      });
    } catch {
      setPinStatus({ checking: false, serviceable: true, codAvailable: true, eta: null });
    }
  };

  const handlePincodeChange = (val: string) => {
    const clean = val.replace(/\D/g, '').slice(0, 6);
    setPincode(clean);
    if (clean.length === 6) {
      void checkPincode(clean);
    } else {
      setPinStatus({ checking: false, serviceable: true, codAvailable: true, eta: null });
    }
  };

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!couponInput.trim() || applyingCoupon) return;
    setApplyingCoupon(true);
    const res = await applyCoupon(couponInput);
    setApplyingCoupon(false);
    if (!res.ok) {
      setCouponError(res.error || 'Invalid coupon code.');
    } else {
      setCouponError(null);
      setCouponInput('');
    }
  };

  const walletDeduction = user && useWallet ? Math.min(total, walletBalance) : 0;
  const finalPayable = Math.max(0, total - walletDeduction);

  const loadRazorpayScript = (): Promise<boolean> =>
    new Promise((resolve) => {
      if (typeof window !== 'undefined' && (window as unknown as { Razorpay?: unknown }).Razorpay) {
        resolve(true);
        return;
      }
      const script = document.createElement('script');
      script.src = 'https://checkout.razorpay.com/v1/checkout.js';
      script.onload = () => resolve(true);
      script.onerror = () => resolve(false);
      document.body.appendChild(script);
    });

  const handlePlaceOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setPaymentError(null);

    if (hasUnavailable) {
      setPaymentError('Some items in your bag are out of stock or unavailable. Please update your bag.');
      return;
    }
    if (!name.trim() || !phone.trim() || !address.trim() || !city.trim() || !state.trim() || !/^[1-9][0-9]{5}$/.test(pincode)) {
      setPaymentError('Please fill in all required contact and delivery details, including a valid 6-digit pincode.');
      return;
    }
    if (!pinStatus.serviceable) {
      setPaymentError('Sorry, delivery is currently unavailable at the entered pincode.');
      return;
    }
    if (!agreed) {
      setPaymentError('Please accept the Terms of Service and unboxing policy.');
      return;
    }

    setIsSubmitting(true);
    try {
      const checkoutRes = await fetch('/api/checkout', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          items: lines.map((l) => ({ productId: l.id, variant: l.variant, qty: l.qty })),
          couponCode: coupon,
          useWallet: Boolean(user && useWallet),
          paymentMethod,
          expectedTotal: total,
          customer: {
            name: name.trim(),
            email: email.trim() || undefined,
            phone: phone.trim(),
          },
          shipping: {
            address: address.trim(),
            city: city.trim(),
            state: state.trim(),
            pincode: pincode.trim(),
          },
        }),
      });

      const checkoutData = await checkoutRes.json();
      if (!checkoutRes.ok) {
        setPaymentError(checkoutData?.error || 'Could not initialize order.');
        setIsSubmitting(false);
        return;
      }

      if (checkoutData.mode === 'confirmed' && checkoutData.order) {
        clearCart();
        if (user) void refreshAccountData();
        setIsSubmitting(false);
        setConfirmedOrder(checkoutData.order as PlacedOrder);
        return;
      }

      // Razorpay flow
      const loaded = await loadRazorpayScript();
      if (!loaded) {
        await fetch('/api/checkout/cancel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ razorpayOrderId: checkoutData.razorpayOrderId, reason: 'cancelled' }),
        }).catch(() => {});
        setPaymentError('Unable to load Razorpay Checkout. Please check your internet connection.');
        setIsSubmitting(false);
        return;
      }

      const RazorpayCtor = (window as unknown as {
        Razorpay: new (opts: Record<string, unknown>) => {
          open: () => void;
          on: (ev: string, cb: (resp: { error?: { description?: string } }) => void) => void;
        };
      }).Razorpay;

      const rzp = new RazorpayCtor({
        key: checkoutData.keyId,
        amount: checkoutData.amount,
        currency: checkoutData.currency,
        name: 'VAISHN',
        description: `Order ${checkoutData.orderNo}`,
        order_id: checkoutData.razorpayOrderId,
        prefill: {
          name,
          email: email || undefined,
          contact: phone,
        },
        theme: {
          color: '#5A2536',
        },
        modal: {
          ondismiss: async () => {
            await fetch('/api/checkout/cancel', {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({ razorpayOrderId: checkoutData.razorpayOrderId, reason: 'cancelled' }),
            }).catch(() => {});
            setIsSubmitting(false);
          },
        },
        handler: async (response: {
          razorpay_order_id: string;
          razorpay_payment_id: string;
          razorpay_signature: string;
        }) => {
          const verifyRes = await fetch('/api/checkout/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(response),
          });
          const verifyData = await verifyRes.json();
          if (!verifyRes.ok || !verifyData.verified || !verifyData.order) {
            setPaymentError(verifyData?.error || 'Payment signature verification failed.');
            setIsSubmitting(false);
            return;
          }

          clearCart();
          if (user) void refreshAccountData();
          setIsSubmitting(false);
          setConfirmedOrder(verifyData.order as PlacedOrder);
        },
      });

      rzp.on('payment.failed', async (resp) => {
        await fetch('/api/checkout/cancel', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            razorpayOrderId: checkoutData.razorpayOrderId,
            reason: 'failed',
            note: resp?.error?.description,
          }),
        }).catch(() => {});
        setPaymentError(resp?.error?.description || 'Payment failed. Please try again.');
        setIsSubmitting(false);
      });

      rzp.open();
    } catch {
      setPaymentError('Unable to complete checkout right now. Please try again.');
      setIsSubmitting(false);
    }
  };

  if (confirmedOrder) {
    return (
      <div className="bg-[#FAF6F0] min-h-screen py-10 md:py-16 text-charcoal">
        <div className="container-x max-w-2xl text-center">
          <div className="rounded-3xl border border-gold/30 bg-white p-8 md:p-12 shadow-xl animate-in fade-in zoom-in-95 duration-400">
            <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-emerald-100 text-emerald-700 shadow-inner mb-6">
              <CheckCircle2 size={44} className="stroke-[2.2]" />
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-gold/15 px-3 py-1 text-xs font-semibold text-gold-dark mb-2">
              <Sparkles size={13} /> Order Successfully Placed
            </span>

            <h1 className="font-display text-3xl sm:text-4xl md:text-5xl font-bold text-burgundy">
              Thank You, {name}!
            </h1>

            <p className="mt-2 text-sm text-charcoal/70">
              Your order <strong className="font-mono text-charcoal text-base">{confirmedOrder.id}</strong> is confirmed.
            </p>

            {/* Tracking Summary Card */}
            <div className="mt-8 rounded-2xl border border-gold/25 bg-[#FAF6F0] p-5 text-left space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-gold/15 pb-3">
                <div>
                  <span className="text-[11px] text-charcoal/50 uppercase tracking-wider font-semibold">
                    Shiprocket Tracking
                  </span>
                  {confirmedOrder.awb ? (
                    <p className="font-mono text-sm font-bold text-burgundy">
                      {confirmedOrder.awb} {confirmedOrder.carrier ? `(${confirmedOrder.carrier})` : ''}
                    </p>
                  ) : (
                    <p className="text-xs font-medium text-charcoal/80 mt-0.5">
                      Tracking number will be shared once your order is dispatched
                    </p>
                  )}
                </div>
                <div className="text-right">
                  <span className="text-[11px] text-charcoal/50 uppercase tracking-wider font-semibold">
                    Est. Delivery
                  </span>
                  <p className="text-sm font-semibold text-charcoal">
                    {pinStatus.eta || '3–5 Business Days'}
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 text-xs pt-1">
                <div>
                  <span className="text-charcoal/50">Payment Mode</span>
                  <p className="font-medium text-charcoal mt-0.5">{confirmedOrder.paymentMethod}</p>
                </div>
                <div>
                  <span className="text-charcoal/50">Total</span>
                  <p className="font-bold text-burgundy mt-0.5">{formatPrice(confirmedOrder.total)}</p>
                </div>
              </div>

              <div className="text-xs pt-1 border-t border-gold/15">
                <span className="text-charcoal/50">Shipping Destination</span>
                <p className="font-medium text-charcoal mt-0.5">{confirmedOrder.address}</p>
              </div>
            </div>

            {/* Unboxing reminder */}
            <div className="mt-6 rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950 text-left flex items-start gap-3">
              <AlertTriangle size={18} className="text-amber-700 shrink-0 mt-0.5" />
              <div>
                <strong>Store Reminder:</strong> As per store terms, please take an unedited 360° video from the sealed Shiprocket courier pouch before breaking the seal to validate any transit claims.
              </div>
            </div>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href={`/track?orderNo=${encodeURIComponent(confirmedOrder.id)}`}
                className="btn-burgundy !px-8 !py-3.5 text-sm font-semibold inline-flex items-center gap-2"
              >
                <Truck size={16} /> Track Shipment Live
              </Link>
              <Link
                href="/"
                className="rounded-full border border-gold/40 bg-white px-6 py-3.5 text-xs font-semibold text-charcoal hover:bg-gold/10 transition"
              >
                Continue Shopping
              </Link>
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (lines.length === 0) {
    return (
      <div className="bg-[#FAF6F0] min-h-screen py-16 text-center text-charcoal">
        <div className="container-x max-w-md">
          <div className="rounded-3xl border border-gold/25 bg-white p-10 shadow-sm">
            <ShoppingBag size={48} className="mx-auto text-gold-dark mb-4" />
            <h1 className="font-display text-3xl font-bold text-burgundy">Your Bag is Empty</h1>
            <p className="mt-2 text-xs text-charcoal/65">
              Add your favourite skin-friendly jewellery pieces to proceed with checkout.
            </p>
            <Link href="/collections/all-jewellery" className="btn-burgundy mt-6 !px-8 !py-3 text-xs block font-semibold">
              Explore Jewellery Catalog
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-[#FAF6F0] min-h-screen py-8 md:py-14 text-charcoal">
      <div className="container-x max-w-6xl">
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-charcoal/60">
          <Link href="/" className="hover:text-burgundy transition">Home</Link>
          <span className="mx-1.5">/</span>
          <span>Shopping Bag</span>
          <span className="mx-1.5">/</span>
          <span className="font-semibold text-charcoal">Secure Checkout</span>
        </nav>

        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold text-burgundy">
              Express Checkout
            </h1>
            <p className="text-xs text-charcoal/60 mt-0.5">
              Encrypted 256-bit SSL · Shiprocket Express Logistics
            </p>
          </div>
        </div>

        <form onSubmit={handlePlaceOrder} className="grid gap-8 lg:grid-cols-12">
          {/* Left Column: Form Details */}
          <div className="lg:col-span-7 space-y-6">
            {/* Step 1: Contact Information */}
            <div className="rounded-3xl border border-gold/25 bg-white p-6 shadow-sm">
              <div className="flex items-center justify-between mb-4 border-b border-gold/15 pb-3">
                <div className="flex items-center gap-2.5">
                  <span className="grid h-7 w-7 place-items-center rounded-full bg-burgundy text-white text-xs font-bold">
                    1
                  </span>
                  <h2 className="font-display text-xl font-semibold text-burgundy">
                    Contact Information
                  </h2>
                </div>
                {user && (
                  <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-[11px] font-semibold text-gold-dark">
                    Signed In: {user.name}
                  </span>
                )}
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Full Name *</label>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    enterKeyHint="next"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    placeholder="Enter your full name"
                    className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-charcoal outline-none focus:border-burgundy focus:bg-white transition"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">Mobile Number *</label>
                  <input
                    type="tel"
                    inputMode="tel"
                    required
                    autoComplete="tel"
                    enterKeyHint="next"
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-charcoal outline-none focus:border-burgundy focus:bg-white transition"
                  />
                </div>
              </div>

              <div className="mt-3">
                <label className="block text-xs font-semibold text-charcoal mb-1">Email (for Invoice &amp; Receipt)</label>
                <input
                  type="email"
                  inputMode="email"
                  autoComplete="email"
                  autoCapitalize="none"
                  autoCorrect="off"
                  spellCheck={false}
                  enterKeyHint="next"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-charcoal outline-none focus:border-burgundy focus:bg-white transition"
                />
              </div>
            </div>

            {/* Step 2: Shipping Address */}
            <div className="rounded-3xl border border-gold/25 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2.5 mb-4 border-b border-gold/15 pb-3">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-burgundy text-white text-xs font-bold">
                  2
                </span>
                <h2 className="font-display text-xl font-semibold text-burgundy">
                  Delivery Address
                </h2>
              </div>

              <div className="space-y-4">
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-charcoal mb-1">PIN Code *</label>
                    <input
                      type="text"
                      inputMode="numeric"
                      pattern="[0-9]*"
                      autoComplete="postal-code"
                      enterKeyHint="next"
                      maxLength={6}
                      required
                      value={pincode}
                      onChange={(e) => handlePincodeChange(e.target.value)}
                      placeholder="6-digit pincode"
                      className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0] px-3.5 py-2.5 text-sm font-mono text-charcoal outline-none focus:border-burgundy focus:bg-white transition"
                    />
                    {pinStatus.checking && (
                      <p className="mt-1 text-[11px] text-charcoal/60">Checking delivery availability...</p>
                    )}
                    {!pinStatus.checking && pinStatus.msg && (
                      <p className={`mt-1 text-[11px] ${pinStatus.serviceable ? 'text-emerald-700' : 'text-red-700'}`}>
                        {pinStatus.msg}
                      </p>
                    )}
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-charcoal mb-1">City *</label>
                    <input
                      type="text"
                      required
                      autoComplete="address-level2"
                      enterKeyHint="next"
                      value={city}
                      onChange={(e) => setCity(e.target.value)}
                      placeholder="City"
                      className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-charcoal outline-none focus:border-burgundy focus:bg-white transition"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-charcoal mb-1">
                    Flat / House No., Apartment, Street Address *
                  </label>
                  <input
                    type="text"
                    required
                    autoComplete="street-address"
                    enterKeyHint="next"
                    value={address}
                    onChange={(e) => setAddress(e.target.value)}
                    placeholder="House no., building, street, landmark"
                    className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-charcoal outline-none focus:border-burgundy focus:bg-white transition"
                  />
                </div>

                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <label className="block text-xs font-semibold text-charcoal mb-1">State *</label>
                    <input
                      type="text"
                      required
                      autoComplete="address-level1"
                      enterKeyHint="done"
                      value={state}
                      onChange={(e) => setState(e.target.value)}
                      placeholder="State"
                      className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0] px-3.5 py-2.5 text-sm text-charcoal outline-none focus:border-burgundy focus:bg-white transition"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-charcoal mb-1">Country</label>
                    <input
                      type="text"
                      disabled
                      value="India"
                      className="w-full rounded-xl border border-gold/20 bg-gray-50 px-3.5 py-2.5 text-sm text-charcoal/60 outline-none"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* Step 3: Payment Options */}
            <div className="rounded-3xl border border-gold/25 bg-white p-6 shadow-sm">
              <div className="flex items-center gap-2.5 mb-4 border-b border-gold/15 pb-3">
                <span className="grid h-7 w-7 place-items-center rounded-full bg-burgundy text-white text-xs font-bold">
                  3
                </span>
                <h2 className="font-display text-xl font-semibold text-burgundy">
                  Payment Method
                </h2>
              </div>

              {user && walletBalance > 0 && (
                <div className="rounded-2xl border-2 border-gold/40 bg-[#FFFDF9] p-4 mb-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Wallet size={22} className="text-burgundy" />
                    <div>
                      <p className="text-xs font-bold text-charcoal">Redeem VAISHN Wallet Balance</p>
                      <p className="text-[11px] text-charcoal/60">Available: ₹{walletBalance}</p>
                    </div>
                  </div>
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={useWallet}
                      onChange={(e) => setUseWallet(e.target.checked)}
                      className="rounded border-gold text-burgundy focus:ring-burgundy h-4 w-4"
                    />
                    <span className="text-xs font-semibold text-burgundy">Apply Balance</span>
                  </label>
                </div>
              )}

              {paymentError && (
                <div className="mb-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
                  {paymentError}
                </div>
              )}

              <div className="space-y-3">
                <label
                  className={`block rounded-2xl border p-4 cursor-pointer transition ${
                    paymentMethod === 'razorpay' ? 'border-burgundy bg-[#FAF6F0]' : 'border-gold/25 bg-white hover:border-gold'
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <input
                        type="radio"
                        name="payment"
                        checked={paymentMethod === 'razorpay'}
                        onChange={() => setPaymentMethod('razorpay')}
                        className="text-burgundy focus:ring-burgundy"
                      />
                      <div>
                        <p className="text-xs font-bold text-charcoal">Pay Online via Razorpay</p>
                        <p className="text-[11px] text-charcoal/60">
                          UPI (GPay, PhonePe, Paytm), Cards, Netbanking &amp; Wallets
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-emerald-50 border border-emerald-200 px-2 py-0.5 text-[10px] font-bold text-emerald-800">
                      Secured
                    </span>
                  </div>
                </label>

                <label
                  className={`block rounded-2xl border p-4 transition ${
                    !pinStatus.codAvailable
                      ? 'border-charcoal/15 bg-gray-50 opacity-60 cursor-not-allowed'
                      : paymentMethod === 'cod'
                      ? 'border-burgundy bg-[#FAF6F0] cursor-pointer'
                      : 'border-gold/25 bg-white hover:border-gold cursor-pointer'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <input
                      type="radio"
                      name="payment"
                      disabled={!pinStatus.codAvailable}
                      checked={paymentMethod === 'cod'}
                      onChange={() => setPaymentMethod('cod')}
                      className="text-burgundy focus:ring-burgundy"
                    />
                    <div>
                      <p className="text-xs font-bold text-charcoal">Cash on Delivery (COD)</p>
                      <p className="text-[11px] text-charcoal/60">
                        {pinStatus.codAvailable
                          ? 'Pay cash or UPI at your doorstep upon delivery'
                          : 'Cash on Delivery is unavailable for this pincode'}
                      </p>
                    </div>
                  </div>
                </label>
              </div>

              <div className="mt-5 rounded-xl border border-gold/25 bg-[#FAF6F0] p-4">
                <label className="flex items-start gap-2.5 cursor-pointer">
                  <input
                    type="checkbox"
                    required
                    checked={agreed}
                    onChange={(e) => setAgreed(e.target.checked)}
                    className="mt-0.5 rounded border-gold text-burgundy focus:ring-burgundy"
                  />
                  <span className="text-[11px] text-charcoal/80 leading-relaxed">
                    I agree to the{' '}
                    <Link href="/terms" target="_blank" className="text-burgundy underline">
                      Terms of Service
                    </Link>
                    , and understand that items are skin-friendly imitation fashion jewellery. I confirm that a continuous 360° unboxing video before breaking the courier seal is required for any transit claims.
                  </span>
                </label>
              </div>
            </div>
          </div>

          {/* Right Column: Order Summary */}
          <div className="lg:col-span-5 space-y-6">
            <div className="rounded-3xl border border-gold/25 bg-white p-6 shadow-sm sticky top-28">
              <h2 className="font-display text-xl font-semibold text-burgundy mb-4 border-b border-gold/15 pb-3">
                Order Summary ({lines.length} {lines.length === 1 ? 'item' : 'items'})
              </h2>

              <div className="max-h-60 overflow-y-auto space-y-3 pr-1 divide-y divide-gold/10">
                {lines.map((item) => (
                  <div key={item.id + item.variant} className="flex gap-3 pt-3 first:pt-0">
                    <div className="h-16 w-14 shrink-0 overflow-hidden rounded-xl bg-ivory-deep border border-gold/15">
                      <ProductImage product={item.product} tone={item.variant} className="h-full w-full object-cover" />
                    </div>
                    <div className="min-w-0 flex-1 text-xs">
                      <p className="font-semibold text-charcoal line-clamp-1">{item.product.name}</p>
                      <p className="text-charcoal/50 capitalize mt-0.5">
                        Tone: {item.variant} · Qty: {item.qty}
                      </p>
                      {item.unavailable ? (
                        <p className="font-semibold text-red-700 mt-1">Out of stock</p>
                      ) : (
                        <p className="font-bold text-burgundy mt-1">{formatPrice(item.product.price * item.qty)}</p>
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {/* Coupon Form */}
              <div className="mt-5 pt-4 border-t border-gold/15">
                {coupon ? (
                  <div className="flex items-center justify-between rounded-xl bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs">
                    <span className="flex items-center gap-1.5 font-bold text-emerald-800">
                      <Tag size={14} /> {coupon} applied ({formatPrice(couponDiscount)} off)
                    </span>
                    <button
                      type="button"
                      onClick={removeCoupon}
                      className="text-red-600 hover:underline text-[11px] font-semibold"
                    >
                      Remove
                    </button>
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value)}
                        placeholder="Enter coupon code"
                        autoCapitalize="characters"
                        autoCorrect="off"
                        spellCheck={false}
                        className="flex-1 rounded-xl border border-gold/30 bg-[#FAF6F0] px-3 py-2 text-xs uppercase outline-none focus:border-burgundy"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        disabled={applyingCoupon}
                        className="btn-burgundy !px-4 !py-2 text-xs font-semibold disabled:opacity-50"
                      >
                        {applyingCoupon ? '...' : 'Apply'}
                      </button>
                    </div>
                    {couponError && <p className="text-[11px] text-red-600">{couponError}</p>}
                  </div>
                )}
              </div>

              {/* Price Breakdown */}
              <div className="mt-5 pt-4 border-t border-gold/15 space-y-2 text-xs">
                <div className="flex justify-between text-charcoal/70">
                  <span>Subtotal MRP</span>
                  <span>{formatPrice(mrpTotal)}</span>
                </div>
                <div className="flex justify-between text-emerald-700 font-medium">
                  <span>Catalog Discount</span>
                  <span>− {formatPrice(productSavings)}</span>
                </div>
                {couponDiscount > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>Coupon Savings</span>
                    <span>− {formatPrice(couponDiscount)}</span>
                  </div>
                )}
                {walletDeduction > 0 && (
                  <div className="flex justify-between text-emerald-700 font-medium">
                    <span>VAISHN Wallet Credit</span>
                    <span>− {formatPrice(walletDeduction)}</span>
                  </div>
                )}
                <div className="flex justify-between text-charcoal/70">
                  <span>Shiprocket Express Delivery</span>
                  <span>{shipping === 0 ? 'FREE' : formatPrice(shipping)}</span>
                </div>
                <div className="flex justify-between border-t border-gold/30 pt-3 text-base font-bold text-burgundy">
                  <span>Total Payable</span>
                  <span>{formatPrice(finalPayable)}</span>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting || hasUnavailable || !pinStatus.serviceable}
                className="btn-burgundy mt-6 !w-full !py-4 text-sm font-semibold tracking-wide disabled:opacity-50 shadow-lg hover:shadow-xl"
              >
                {isSubmitting ? 'Processing Order...' : `Place Order · ${formatPrice(finalPayable)}`}
              </button>

              <div className="mt-4 flex items-center justify-center gap-2 text-[11px] text-charcoal/50">
                <ShieldCheck size={14} className="text-gold-dark" />
                <span>100% Secure Checkout · Vaishn Fashion LLP</span>
              </div>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
}
