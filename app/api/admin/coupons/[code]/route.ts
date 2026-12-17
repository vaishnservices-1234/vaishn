import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertAdmin } from '@/lib/admin-auth';
import { getSupabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const QuickSchema = z.object({
  quick: z.literal(true),
  active: z.boolean(),
});

const UpdateSchema = z
  .object({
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

export async function PATCH(req: Request, { params }: { params: { code: string } }) {
  const auth = await assertAdmin();
  if ('error' in auth) return auth.error;

  const code = decodeURIComponent(params.code).trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ error: 'Coupon code is required.' }, { status: 400 });
  }

  try {
    const body = await req.json();
    const supabase = getSupabaseAdmin();

    if (body?.quick === true) {
      const q = QuickSchema.safeParse(body);
      if (!q.success) {
        return NextResponse.json({ error: 'Invalid status payload.' }, { status: 400 });
      }
      const { data, error } = await supabase
        .from('coupons')
        .update({ active: q.data.active })
        .eq('code', code)
        .select('code, pct, flat, min_subtotal, max_uses, used_count, active')
        .maybeSingle();

      if (error || !data) {
        return NextResponse.json({ error: error?.message || 'Coupon not found.' }, { status: 404 });
      }
      return NextResponse.json({ coupon: data });
    }

    const parsed = UpdateSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid coupon data.' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const { data, error } = await supabase
      .from('coupons')
      .update({
        pct: d.type === 'pct' ? d.value : null,
        flat: d.type === 'flat' ? d.value : null,
        min_subtotal: d.minSubtotal,
        max_uses: d.maxUses,
        active: d.active,
      })
      .eq('code', code)
      .select('code, pct, flat, min_subtotal, max_uses, used_count, active')
      .maybeSingle();

    if (error || !data) {
      return NextResponse.json({ error: error?.message || 'Coupon not found.' }, { status: 404 });
    }
    return NextResponse.json({ coupon: data });
  } catch {
    return NextResponse.json({ error: 'Unable to update coupon.' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { code: string } }) {
  const auth = await assertAdmin();
  if ('error' in auth) return auth.error;

  const code = decodeURIComponent(params.code).trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ error: 'Coupon code is required.' }, { status: 400 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { error } = await supabase.from('coupons').delete().eq('code', code);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Unable to delete coupon.' }, { status: 500 });
  }
}
