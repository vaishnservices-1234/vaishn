import { NextResponse } from 'next/server';
import { z } from 'zod';
import { getSessionUser } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const BodySchema = z.object({
  code: z.string().trim().min(1, 'Please enter a voucher code.'),
});

export async function POST(req: Request) {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Please sign in to redeem a voucher.' }, { status: 401 });
  }

  try {
    const parsed = BodySchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: 'Please enter a valid voucher code.' }, { status: 400 });
    }

    const code = parsed.data.code.toUpperCase();
    const supabase = getSupabaseAdmin();
    const { data: result, error } = await supabase.rpc('redeem_voucher', {
      p_user: user.id,
      p_code: code,
    });

    if (error) {
      return NextResponse.json({ error: 'Unable to redeem voucher right now.' }, { status: 500 });
    }

    const credited = Number(result ?? 0);
    if (credited === 0) {
      return NextResponse.json({ error: 'Invalid or expired voucher code' }, { status: 400 });
    }
    if (credited === -1) {
      return NextResponse.json({ error: 'You have already redeemed this voucher' }, { status: 409 });
    }

    const { data: u } = await supabase
      .from('users')
      .select('wallet_balance')
      .eq('id', user.id)
      .single();

    return NextResponse.json({
      credited,
      balance: Number(u?.wallet_balance ?? user.walletBalance + credited),
      message: `₹${credited} added to your VAISHN Wallet successfully!`,
    });
  } catch {
    return NextResponse.json({ error: 'Unable to redeem voucher right now.' }, { status: 500 });
  }
}
