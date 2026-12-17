import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertAdmin } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const CouponSchema = z
  .object({
    code: z
      .string()
      .trim()
      .min(2, 'Coupon code must be at least 2 characters.')
      .max(32, 'Coupon code is too long.')
      .regex(/^[A-Za-z0-9_-]+$/, 'Code can only contain letters, numbers, - and _.')
      .transform((s) => s.toUpperCase()),
    type: z.enum(['pct', 'flat']),
    value: z.coerce.number().int().positive('Discount value must be greater than 0.'),
    minSubtotal: z.coerce.number().int().min(0, 'Minimum subtotal cannot be negative.').default(0),
    maxUses: z
      .union([z.coerce.number().int().positive('Max uses must be at least 1.'), z.null(), z.literal('')])
      .optional()
      .transform((v) => (v === '' || v === undefined ? null : v)),
    active: z.boolean().default(true),
  })
  .refine((d) => (d.type === 'pct' ? d.value >= 1 && d.value <= 90 : d.value > 0), {
    message: 'Percentage discount must be between 1% and 90%.',
    path: ['value'],
  });

export async function GET() {
  const auth = await assertAdmin();
  if ('error' in auth) return auth.error;

  try {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('coupons')
      .select('code, pct, flat, min_subtotal, max_uses, used_count, active')
      .order('code', { ascending: true });

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ coupons: data ?? [] });
  } catch {
    return NextResponse.json({ error: 'Unable to load coupons.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await assertAdmin();
  if ('error' in auth) return auth.error;

  try {
    const parsed = CouponSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid coupon data.' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('coupons')
      .insert({
        code: d.code,
        pct: d.type === 'pct' ? d.value : null,
        flat: d.type === 'flat' ? d.value : null,
        min_subtotal: d.minSubtotal,
        max_uses: d.maxUses,
        active: d.active,
      })
      .select('code, pct, flat, min_subtotal, max_uses, used_count, active')
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ error: `Coupon "${d.code}" already exists.` }, { status: 409 });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ coupon: data }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Unable to create coupon.' }, { status: 500 });
  }
}
