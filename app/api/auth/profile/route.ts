import { NextResponse } from 'next/server';
import { getSessionUser, toPublicUser, updateUserById } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function PATCH(req: Request) {
  const sessionUser = await getSessionUser();
  if (!sessionUser) {
    return NextResponse.json({ error: 'Authentication required.' }, { status: 401 });
  }

  try {
    const body = await req.json();
    const updated = await updateUserById(sessionUser.id, {
      name: typeof body?.name === 'string' && body.name.trim().length >= 2 ? body.name : undefined,
      phone: typeof body?.phone === 'string' && body.phone.trim().length >= 10 ? body.phone : undefined,
      address: typeof body?.address === 'string' ? body.address : undefined,
      city: typeof body?.city === 'string' ? body.city : undefined,
      state: typeof body?.state === 'string' ? body.state : undefined,
      pincode: typeof body?.pincode === 'string' ? body.pincode : undefined,
    });
    if (!updated) {
      return NextResponse.json({ error: 'Account not found.' }, { status: 404 });
    }
    return NextResponse.json({ user: toPublicUser(updated) });
  } catch {
    return NextResponse.json({ error: 'Unable to update profile.' }, { status: 500 });
  }
}
