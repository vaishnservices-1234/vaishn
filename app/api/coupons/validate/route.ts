import { NextResponse } from 'next/server';
import { getSupabaseAdmin } from '@/lib/supabase';
import { formatCouponLabel } from '@/lib/pricing';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET(req: Request) {
  try {
    const { searchParams } = new URL(req.url);
    const code = (searchParams.get('code') || '').trim().toUpperCase();
    if (!code) {
      return NextResponse.json({ valid: false, error: 'Please enter a coupon code.' }, { status: 400 });
    }

    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('coupons')
      .select('code, pct, flat, min_subtotal, max_uses, used_count, active')
      .eq('code', code)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ valid: false, error: 'Unable to validate coupon.' }, { status: 500 });
    }
    if (!data || !data.active) {
      return NextResponse.json({ valid: false, error: 'Invalid or expired coupon code.' }, { status: 404 });
    }
    if (data.max_uses !== null && data.used_count >= data.max_uses) {
      return NextResponse.json({ valid: false, error: 'This coupon has reached its usage limit.' }, { status: 404 });
    }

    const coupon = {
      code: data.code,
      pct: data.pct,
      flat: data.flat,
      minSubtotal: Number(data.min_subtotal ?? 0),
      label: formatCouponLabel({ pct: data.pct, flat: data.flat }),
    };

    return NextResponse.json({ valid: true, coupon });
  } catch {
    return NextResponse.json({ valid: false, error: 'Unable to validate coupon.' }, { status: 500 });
  }
}
