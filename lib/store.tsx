'use client';
import { createContext, useCallback, useContext, useEffect, useMemo, useState, ReactNode } from 'react';
import { Product, Tone } from './data';
import { useCatalog } from './catalog-context';
import { computeTotals, CouponInfo, formatCouponLabel, FREE_SHIP, SHIP_FEE } from './pricing';

export { FREE_SHIP, SHIP_FEE };

export interface CartItem {
  id: string;
  variant: Tone;
  qty: number;
}

export interface UserProfile {
  id?: string;
  name: string;
  phone: string;
  email: string;
  address?: string;
  city?: string;
  state?: string;
  pincode?: string;
}

export interface OrderItemSummary {
  id: string;
  productId: string | null;
  name: string;
  slug: string | null;
  image: string | null;
  variant: string | null;
  unitPrice: number;
  unitMrp: number;
  qty: number;
}

export interface PlacedOrder {
  id: string; // order_no (e.g. VSH-100001)
  uuid?: string;
  date: string;
  items: OrderItemSummary[];
  subtotal: number;
  discount: number;
  walletUsed: number;
  shipping: number;
  total: number;
  payable: number;
  status: string;
  paymentStatus: string;
  awb: string | null;
  carrier: string | null;
  address: string;
  paymentMethod: string;
  canPayNow?: boolean;
}

export interface Line extends CartItem {
  product: Product;
  unavailable: boolean;
}

interface Ctx {
  lines: Line[];
  count: number;
  hasUnavailable: boolean;
  subtotal: number;
  mrpTotal: number;
  productSavings: number;
  couponDiscount: number;
  shipping: number;
  total: number;
  coupon: string | null;
  couponInfo: CouponInfo | null;
  applyCoupon: (c: string) => Promise<{ ok: boolean; error?: string; label?: string }>;
  removeCoupon: () => void;
  add: (id: string, variant?: Tone, qty?: number, open?: boolean) => void;
  remove: (id: string, variant: Tone) => void;
  setQty: (id: string, variant: Tone, qty: number) => void;
  clearCart: () => void;
  wishlist: string[];
  toggleWish: (id: string) => void;
  recent: string[];
  viewed: (id: string) => void;
  cartOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  searchOpen: boolean;
  openSearch: () => void;
  closeSearch: () => void;
  drawerOpen: boolean;
  openDrawer: () => void;
  closeDrawer: () => void;

  // User Profile & Authentication
  user: UserProfile | null;
  authLoading: boolean;
  signIn: (email: string, password: string) => Promise<{ ok: boolean; error?: string }>;
  signUp: (input: { name: string; email: string; phone: string; password: string }) => Promise<{ ok: boolean; error?: string }>;
  logout: () => Promise<void>;
  updateProfile: (data: Partial<UserProfile>) => Promise<{ ok: boolean; error?: string }>;

  // Wallet & Orders (server-backed)
  walletBalance: number;
  redeemVoucher: (code: string) => Promise<{ ok: boolean; msg: string }>;
  orders: PlacedOrder[];
  refreshAccountData: () => Promise<void>;
}

const StoreCtx = createContext<Ctx | null>(null);
export const useStore = () => {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('StoreProvider missing');
  return c;
};

const read = <T,>(k: string, d: T): T => {
  try {
    const v = localStorage.getItem(k);
    return v ? (JSON.parse(v) as T) : d;
  } catch {
    return d;
  }
};

export function StoreProvider({ children }: { children: ReactNode }) {
  const { byId } = useCatalog();
  const [cart, setCart] = useState<CartItem[]>([]);
  const [wishlist, setWishlist] = useState<string[]>([]);
  const [recent, setRecent] = useState<string[]>([]);
  const [couponInfo, setCouponInfo] = useState<CouponInfo | null>(null);
  const [user, setUser] = useState<UserProfile | null>(null);
  const [walletBalance, setWalletBalance] = useState<number>(0);
  const [orders, setOrders] = useState<PlacedOrder[]>([]);
  const [authLoading, setAuthLoading] = useState(true);
  const [ready, setReady] = useState(false);
  const [cartOpen, setCartOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const refreshAccountData = useCallback(async () => {
    try {
      const [wRes, oRes] = await Promise.all([
        fetch('/api/wallet', { cache: 'no-store' }),
        fetch('/api/orders', { cache: 'no-store' }),
      ]);
      if (wRes.ok) {
        const wData = await wRes.json();
        setWalletBalance(Number(wData.balance ?? 0));
      }
      if (oRes.ok) {
        const oData = await oRes.json();
        setOrders(Array.isArray(oData.orders) ? oData.orders : []);
      }
    } catch {}
  }, []);

  useEffect(() => {
    const savedCart = read<CartItem[]>('vaishn-cart', []).filter((c) => {
      const p = byId(c.id);
      return Boolean(p && p.isActive);
    });
    const savedWish = read<string[]>('vaishn-wishlist', []).filter((id) => {
      const p = byId(id);
      return Boolean(p && p.isActive);
    });
    const savedRecent = read<string[]>('vaishn-recent', []).filter((id) => {
      const p = byId(id);
      return Boolean(p && p.isActive);
    });
    const savedCoupon = read<string | null>('vaishn-coupon', null);

    setCart(savedCart);
    setWishlist(savedWish);
    setRecent(savedRecent);
    setReady(true);

    if (savedCoupon) {
      fetch(`/api/coupons/validate?code=${encodeURIComponent(savedCoupon)}`, { cache: 'no-store' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.valid && d.coupon) {
            setCouponInfo({
              ...d.coupon,
              label: formatCouponLabel(d.coupon),
            });
          } else {
            localStorage.removeItem('vaishn-coupon');
          }
        })
        .catch(() => {});
    }

    fetch('/api/auth/me', { cache: 'no-store' })
      .then((r) => (r.ok ? r.json() : { user: null }))
      .then((data) => {
        if (data?.user) {
          setUser(data.user);
          void refreshAccountData();
        } else {
          setUser(null);
          setWalletBalance(0);
          setOrders([]);
        }
      })
      .catch(() => {})
      .finally(() => setAuthLoading(false));
  }, [byId, refreshAccountData]);

  useEffect(() => {
    if (!ready) return;
    try {
      localStorage.setItem('vaishn-cart', JSON.stringify(cart));
      localStorage.setItem('vaishn-wishlist', JSON.stringify(wishlist));
      localStorage.setItem('vaishn-recent', JSON.stringify(recent));
      localStorage.setItem('vaishn-coupon', JSON.stringify(couponInfo?.code ?? null));
    } catch {}
  }, [cart, wishlist, recent, couponInfo, ready]);

  useEffect(() => {
    document.body.style.overflow = cartOpen || searchOpen || drawerOpen ? 'hidden' : '';
  }, [cartOpen, searchOpen, drawerOpen]);

  const add = useCallback(
    (id: string, variant?: Tone, qty = 1, open = true) => {
      const p = byId(id);
      if (!p || !p.isActive || p.stock <= 0) return;
      const v = variant ?? p.tone;
      setCart((c) => {
        const i = c.findIndex((x) => x.id === id && x.variant === v);
        if (i >= 0) {
          return c.map((x, j) => (j === i ? { ...x, qty: Math.min(x.qty + qty, Math.min(10, p.stock)) } : x));
        }
        return [...c, { id, variant: v, qty: Math.min(qty, Math.min(10, p.stock)) }];
      });
      if (open) setCartOpen(true);
    },
    [byId]
  );

  const remove = useCallback(
    (id: string, v: Tone) => setCart((c) => c.filter((x) => !(x.id === id && x.variant === v))),
    []
  );

  const setQty = useCallback(
    (id: string, v: Tone, qty: number) => {
      const p = byId(id);
      const maxQty = p ? Math.min(10, Math.max(1, p.stock)) : 10;
      setCart((c) =>
        qty < 1
          ? c.filter((x) => !(x.id === id && x.variant === v))
          : c.map((x) => (x.id === id && x.variant === v ? { ...x, qty: Math.min(qty, maxQty) } : x))
      );
    },
    [byId]
  );

  const clearCart = useCallback(() => {
    setCart([]);
    setCouponInfo(null);
  }, []);

  const toggleWish = useCallback(
    (id: string) => setWishlist((w) => (w.includes(id) ? w.filter((x) => x !== id) : [...w, id])),
    []
  );

  const viewed = useCallback(
    (id: string) => setRecent((r) => [id, ...r.filter((x) => x !== id)].slice(0, 10)),
    []
  );

  const applyCoupon = useCallback(async (raw: string) => {
    const clean = raw.trim().toUpperCase();
    if (!clean) return { ok: false, error: 'Please enter a coupon code.' };
    try {
      const res = await fetch(`/api/coupons/validate?code=${encodeURIComponent(clean)}`, { cache: 'no-store' });
      const data = await res.json();
      if (!res.ok || !data?.valid || !data?.coupon) {
        return { ok: false, error: data?.error || 'That code is not valid.' };
      }
      const label = formatCouponLabel(data.coupon);
      setCouponInfo({ ...data.coupon, label });
      return { ok: true, label };
    } catch {
      return { ok: false, error: 'Unable to validate coupon right now.' };
    }
  }, []);

  const removeCoupon = useCallback(() => setCouponInfo(null), []);

  // Auth operations
  const signIn = useCallback(
    async (email: string, password: string) => {
      try {
        const res = await fetch('/api/auth/signin', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json();
        if (!res.ok) return { ok: false, error: data?.error || 'Sign in failed.' };
        setUser(data.user);
        void refreshAccountData();
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error. Please try again.' };
      }
    },
    [refreshAccountData]
  );

  const signUp = useCallback(
    async (input: { name: string; email: string; phone: string; password: string }) => {
      try {
        const res = await fetch('/api/auth/signup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(input),
        });
        const data = await res.json();
        if (!res.ok) return { ok: false, error: data?.error || 'Sign up failed.' };
        setUser(data.user);
        void refreshAccountData();
        return { ok: true };
      } catch {
        return { ok: false, error: 'Network error. Please try again.' };
      }
    },
    [refreshAccountData]
  );

  const logout = useCallback(async () => {
    try {
      await fetch('/api/auth/signout', { method: 'POST' });
    } catch {}
    setUser(null);
    setWalletBalance(0);
    setOrders([]);
  }, []);

  const updateProfile = useCallback(async (data: Partial<UserProfile>) => {
    try {
      const res = await fetch('/api/auth/profile', {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });
      const json = await res.json();
      if (!res.ok) {
        return { ok: false, error: json?.error || 'Could not update profile.' };
      }
      setUser(json.user);
      return { ok: true };
    } catch {
      return { ok: false, error: 'Network error while saving profile.' };
    }
  }, []);

  // Wallet operations (server-backed)
  const redeemVoucher = useCallback(
    async (code: string) => {
      const clean = code.trim().toUpperCase();
      if (!clean) return { ok: false, msg: 'Please enter a voucher code.' };
      try {
        const res = await fetch('/api/wallet/redeem', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ code: clean }),
        });
        const data = await res.json();
        if (!res.ok) {
          return { ok: false, msg: data?.error || 'Unable to redeem voucher.' };
        }
        setWalletBalance(Number(data.balance ?? 0));
        return { ok: true, msg: data.message || `₹${data.credited} added to your VAISHN Wallet!` };
      } catch {
        return { ok: false, msg: 'Network error. Please try again.' };
      }
    },
    []
  );

  const value = useMemo<Ctx>(() => {
    const lines: Line[] = cart
      .map((c) => {
        const p = byId(c.id);
        if (!p) return null;
        const unavailable = !p.isActive || p.stock <= 0 || c.qty > p.stock;
        return { ...c, product: p, unavailable };
      })
      .filter((l): l is Line => Boolean(l));

    const availableLines = lines.filter((l) => !l.unavailable);
    const totals = computeTotals(
      availableLines.map((l) => ({ price: l.product.price, mrp: l.product.mrp, qty: l.qty })),
      couponInfo
    );

    return {
      lines,
      count: lines.reduce((s, l) => s + l.qty, 0),
      hasUnavailable: lines.some((l) => l.unavailable),
      subtotal: totals.subtotal,
      mrpTotal: totals.mrpTotal,
      productSavings: totals.productSavings,
      couponDiscount: totals.couponDiscount,
      shipping: totals.shipping,
      total: totals.total,
      coupon: couponInfo?.code ?? null,
      couponInfo,
      applyCoupon,
      removeCoupon,
      add,
      remove,
      setQty,
      clearCart,
      wishlist,
      toggleWish,
      recent,
      viewed,
      cartOpen,
      openCart: () => setCartOpen(true),
      closeCart: () => setCartOpen(false),
      searchOpen,
      openSearch: () => setSearchOpen(true),
      closeSearch: () => setSearchOpen(false),
      drawerOpen,
      openDrawer: () => setDrawerOpen(true),
      closeDrawer: () => setDrawerOpen(false),
      user,
      authLoading,
      signIn,
      signUp,
      logout,
      updateProfile,
      walletBalance,
      redeemVoucher,
      orders,
      refreshAccountData,
    };
  }, [
    cart,
    byId,
    couponInfo,
    wishlist,
    recent,
    cartOpen,
    searchOpen,
    drawerOpen,
    user,
    authLoading,
    walletBalance,
    orders,
    applyCoupon,
    removeCoupon,
    add,
    remove,
    setQty,
    clearCart,
    toggleWish,
    viewed,
    signIn,
    signUp,
    logout,
    updateProfile,
    redeemVoucher,
    refreshAccountData,
  ]);

  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}
