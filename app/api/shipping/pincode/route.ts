import { NextResponse } from 'next/server';
import { checkServiceability } from '@/lib/shiprocket';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const postalCache = new Map<string, { city: string; state: string; expiresAt: number }>();

async function lookupPostal(pin: string): Promise<{ city: string; state: string }> {
  const cached = postalCache.get(pin);
  if (cached && cached.expiresAt > Date.now()) {
    return { city: cached.city, state: cached.state };
  }
  try {
    const res = await fetch(`https://api.postalpincode.in/pincode/${pin}`, { cache: 'no-store' });
    if (!res.ok) return { city: '', state: '' };
    const data = (await res.json()) as Array<{
      Status?: string;
      PostOffice?: Array<{ District?: string; State?: string }>;
    }>;
    const po = data?.[0]?.Status === 'Success' ? data[0].PostOffice?.[0] : undefined;
    const city = po?.District || '';
    const state = po?.State || '';
    if (city || state) {
      postalCache.set(pin, { city, state, expiresAt: Date.now() + 24 * 60 * 60 * 1000 });
    }
    return { city, state };
  } catch {
    return { city: '', state: '' };
  }
}

export async function GET(req: Request) {
  const { searchParams } = new URL(req.url);
  const pin = (searchParams.get('pin') || '').trim();
  const cod = searchParams.get('cod') === '1';
  const weight = Number(searchParams.get('weight') || '0.2');

  if (!/^[1-9][0-9]{5}$/.test(pin)) {
    return NextResponse.json({ error: 'Please enter a valid 6-digit pincode.' }, { status: 400 });
  }

  const [postal, service] = await Promise.all([
    lookupPostal(pin),
    checkServiceability(pin, cod, weight),
  ]);

  return NextResponse.json({
    pincode: pin,
    city: postal.city,
    state: postal.state,
    ...service,
  });
}
