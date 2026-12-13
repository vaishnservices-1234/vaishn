import { timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import { NextResponse } from 'next/server';
import { setSessionCookie, upsertGoogleUser } from '@/lib/auth';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const STATE_COOKIE = 'vaishn_oauth_state';

function getAppOrigin(req: Request): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured) return configured.replace(/\/$/, '');
  return new URL(req.url).origin;
}

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function extractNext(state: string): string {
  const parts = state.split('.');
  if (parts.length !== 2) return '/account';
  try {
    const decoded = Buffer.from(parts[1], 'base64url').toString('utf8');
    if (decoded.startsWith('/') && !decoded.startsWith('//')) return decoded;
  } catch {}
  return '/account';
}

function clearStateCookie(res: NextResponse): void {
  res.cookies.set(STATE_COOKIE, '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export async function GET(req: Request) {
  const origin = getAppOrigin(req);
  const { searchParams } = new URL(req.url);
  const code = searchParams.get('code');
  const state = searchParams.get('state') || '';
  const oauthError = searchParams.get('error');

  if (oauthError) {
    const res = NextResponse.redirect(`${origin}/auth?error=google_cancelled`);
    clearStateCookie(res);
    return res;
  }

  const clientId = process.env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = process.env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    const res = NextResponse.redirect(`${origin}/auth?error=google_not_configured`);
    clearStateCookie(res);
    return res;
  }

  const cookieStore = await cookies();
  const savedState = cookieStore.get(STATE_COOKIE)?.value || '';
  if (!code || !state || !savedState || !safeEqual(state, savedState)) {
    const res = NextResponse.redirect(`${origin}/auth?error=google_state_invalid`);
    clearStateCookie(res);
    return res;
  }

  try {
    const redirectUri = `${origin}/api/auth/google/callback`;
    const tokenRes = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        code,
        client_id: clientId,
        client_secret: clientSecret,
        redirect_uri: redirectUri,
        grant_type: 'authorization_code',
      }),
      cache: 'no-store',
    });

    if (!tokenRes.ok) {
      const res = NextResponse.redirect(`${origin}/auth?error=google_token_failed`);
      clearStateCookie(res);
      return res;
    }

    const tokenData = (await tokenRes.json()) as { access_token?: string };
    if (!tokenData.access_token) {
      const res = NextResponse.redirect(`${origin}/auth?error=google_token_failed`);
      clearStateCookie(res);
      return res;
    }

    const profileRes = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${tokenData.access_token}` },
      cache: 'no-store',
    });

    if (!profileRes.ok) {
      const res = NextResponse.redirect(`${origin}/auth?error=google_profile_failed`);
      clearStateCookie(res);
      return res;
    }

    const profile = (await profileRes.json()) as {
      email?: string;
      email_verified?: boolean;
      name?: string;
    };

    if (!profile.email || !profile.email_verified) {
      const res = NextResponse.redirect(`${origin}/auth?error=google_email_unverified`);
      clearStateCookie(res);
      return res;
    }

    const user = await upsertGoogleUser({
      name: profile.name || profile.email.split('@')[0],
      email: profile.email,
    });

    const nextPath = extractNext(state);
    const target = nextPath === '/admin' && !user.admin ? '/admin/unauthorized' : nextPath;

    const res = NextResponse.redirect(`${origin}${target}`);
    clearStateCookie(res);
    setSessionCookie(res, user);
    return res;
  } catch (err) {
    console.error('[GET /api/auth/google/callback]', err);
    const res = NextResponse.redirect(`${origin}/auth?error=google_failed`);
    clearStateCookie(res);
    return res;
  }
}
