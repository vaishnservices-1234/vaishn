import { NextResponse } from 'next/server';
import { getSessionUser } from '@/lib/auth';
import { getSupabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const user = await getSessionUser();
  if (!user) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  try {
    const supabase = getSupabaseAdmin();
    const { data: txns } = await supabase
      .from('wallet_transactions')
      .select('id, amount, type, ref, created_at')
      .eq('user_id', user.id)
      .order('created_at', { ascending: false })
      .limit(20);

    return NextResponse.json({
      balance: user.walletBalance,
      transactions: txns ?? [],
    });
  } catch {
    return NextResponse.json({ error: 'Unable to load wallet.' }, { status: 500 });
  }
}
