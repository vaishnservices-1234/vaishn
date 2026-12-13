export const FREE_SHIP = 1499;
export const SHIP_FEE = 99;

export interface CouponInfo {
  code: string;
  pct?: number | null;
  flat?: number | null;
  minSubtotal?: number;
  label?: string;
}

export interface PricingLine {
  price: number;
  mrp: number;
  qty: number;
}

export interface ComputedTotals {
  subtotal: number;
  mrpTotal: number;
  productSavings: number;
  couponDiscount: number;
  shipping: number;
  total: number;
}

export function formatCouponLabel(c: Pick<CouponInfo, 'pct' | 'flat'>): string {
  if (c.pct) return `${c.pct}% off`;
  if (c.flat) return `₹${c.flat} off`;
  return 'Discount';
}

export function computeTotals(lines: PricingLine[], coupon?: CouponInfo | null): ComputedTotals {
  const subtotal = Math.round(lines.reduce((s, l) => s + Math.round(l.price) * l.qty, 0));
  const mrpTotal = Math.round(lines.reduce((s, l) => s + Math.round(l.mrp) * l.qty, 0));
  const productSavings = Math.max(0, mrpTotal - subtotal);

  let couponDiscount = 0;
  if (coupon && subtotal > 0 && subtotal >= (coupon.minSubtotal ?? 0)) {
    if (coupon.pct) {
      couponDiscount = Math.min(subtotal, Math.round((subtotal * coupon.pct) / 100));
    } else if (coupon.flat) {
      couponDiscount = Math.min(subtotal, Math.round(coupon.flat));
    }
  }

  const afterDiscount = Math.max(0, subtotal - couponDiscount);
  const shipping = subtotal === 0 || afterDiscount >= FREE_SHIP ? 0 : SHIP_FEE;
  const total = afterDiscount + shipping;

  return {
    subtotal,
    mrpTotal,
    productSavings,
    couponDiscount,
    shipping,
    total,
  };
}
