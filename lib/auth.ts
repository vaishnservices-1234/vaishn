import { createHmac, randomBytes, scryptSync, timingSafeEqual } from 'node:crypto';
import { cookies } from 'next/headers';
import type { NextResponse } from 'next/server';
import { getSupabaseAdmin } from './supabase';

export interface StoredUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  passwordHash: string;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  walletBalance: number;
  admin: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface PublicUser {
  id: string;
  name: string;
  email: string;
  phone: string;
  address?: string | null;
  city?: string | null;
  state?: string | null;
  pincode?: string | null;
  walletBalance: number;
  admin: boolean;
  createdAt: string;
}

interface SessionPayload {
  sub: string;
  email: string;
  exp: number;
}

interface DbUserRow {
  id: string;
  name: string;
  email: string;
  phone: string;
  password_hash: string;
  address: string | null;
  city: string | null;
  state: string | null;
  pincode: string | null;
  wallet_balance: number;
  admin?: boolean | null;
  created_at: string;
  updated_at: string;
}

function getCookieName(): string {
  return process.env.AUTH_COOKIE_NAME?.trim() || 'vaishn_session';
}

function getTtlDays(): number {
  return Math.max(1, Number(process.env.AUTH_SESSION_TTL_DAYS || 30));
}

const globalForAuth = globalThis as unknown as {
  __vaishnDevSecret?: string;
  __vaishnWarnedMissingSecret?: boolean;
};

export function getAuthSecret(): string {
  const envSecret = process.env.AUTH_SECRET?.trim();
  if (envSecret) return envSecret;

  if (process.env.NODE_ENV === 'production') {
    throw new Error('AUTH_SECRET is required in production.');
  }

  if (!globalForAuth.__vaishnWarnedMissingSecret) {
    globalForAuth.__vaishnWarnedMissingSecret = true;
    console.warn(
      '[VAISHN Auth] AUTH_SECRET is not set. Using a shared in-memory dev secret. Add AUTH_SECRET to .env for persistent sessions across restarts.'
    );
  }
  if (!globalForAuth.__vaishnDevSecret) {
    globalForAuth.__vaishnDevSecret = randomBytes(32).toString('hex');
  }
  return globalForAuth.__vaishnDevSecret;
}

function mapRow(row: DbUserRow): StoredUser {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    phone: row.phone,
    passwordHash: row.password_hash,
    address: row.address,
    city: row.city,
    state: row.state,
    pincode: row.pincode,
    walletBalance: Number(row.wallet_balance ?? 0),
    admin: Boolean(row.admin),
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export function toPublicUser(u: StoredUser): PublicUser {
  return {
    id: u.id,
    name: u.name,
    email: u.email,
    phone: u.phone,
    address: u.address,
    city: u.city,
    state: u.state,
    pincode: u.pincode,
    walletBalance: u.walletBalance,
    admin: u.admin,
    createdAt: u.createdAt,
  };
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString('hex');
  const hash = scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${hash}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, keyHex] = storedHash.split(':');
  if (!salt || !keyHex) return false;
  const derived = scryptSync(password, salt, 64);
  const storedBuf = Buffer.from(keyHex, 'hex');
  if (derived.length !== storedBuf.length) return false;
  return timingSafeEqual(derived, storedBuf);
}

export function signHmac(data: string): string {
  return createHmac('sha256', getAuthSecret()).update(data).digest('base64url');
}

export function verifyHmac(encoded: string, sig: string): boolean {
  const expectedSig = signHmac(encoded);
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (sigBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(sigBuf, expectedBuf);
}

export function createSessionToken(user: Pick<StoredUser, 'id' | 'email'>): string {
  const payload: SessionPayload = {
    sub: user.id,
    email: user.email,
    exp: Date.now() + getTtlDays() * 24 * 60 * 60 * 1000,
  };
  const encoded = Buffer.from(JSON.stringify(payload), 'utf8').toString('base64url');
  return `${encoded}.${signHmac(encoded)}`;
}

export function verifySessionToken(token: string | undefined): SessionPayload | null {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [encoded, sig] = parts;
  if (!verifyHmac(encoded, sig)) return null;
  try {
    const payload = JSON.parse(Buffer.from(encoded, 'base64url').toString('utf8')) as SessionPayload;
    if (!payload?.sub || !payload?.exp || payload.exp < Date.now()) return null;
    return payload;
  } catch {
    return null;
  }
}

export async function findUserByEmail(email: string): Promise<StoredUser | undefined> {
  const normalized = email.trim().toLowerCase();
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('email', normalized)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapRow(data as DbUserRow) : undefined;
}

export async function findUserById(id: string): Promise<StoredUser | undefined> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', id)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapRow(data as DbUserRow) : undefined;
}

export async function createUser(input: {
  name: string;
  email: string;
  phone: string;
  password: string;
}): Promise<StoredUser> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = await findUserByEmail(normalizedEmail);
  if (existing) {
    throw new Error('EMAIL_EXISTS');
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('users')
    .insert({
      name: input.name.trim(),
      email: normalizedEmail,
      phone: input.phone.trim(),
      password_hash: hashPassword(input.password),
    })
    .select('*')
    .single();

  if (error) {
    if (error.code === '23505') throw new Error('EMAIL_EXISTS');
    throw new Error(error.message);
  }
  return mapRow(data as DbUserRow);
}

export async function upsertGoogleUser(input: {
  name: string;
  email: string;
}): Promise<StoredUser> {
  const normalizedEmail = input.email.trim().toLowerCase();
  const existing = await findUserByEmail(normalizedEmail);
  if (existing) {
    return existing;
  }

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('users')
    .insert({
      name: input.name.trim() || normalizedEmail.split('@')[0],
      email: normalizedEmail,
      phone: '',
      password_hash: hashPassword(randomBytes(32).toString('hex')),
      admin: false,
    })
    .select('*')
    .single();

  if (error) {
    // Handle concurrent first-time sign-in race cleanly
    if (error.code === '23505') {
      const retry = await findUserByEmail(normalizedEmail);
      if (retry) return retry;
    }
    throw new Error(error.message);
  }
  return mapRow(data as DbUserRow);
}

export async function updateUserById(
  id: string,
  updates: Partial<Pick<StoredUser, 'name' | 'phone' | 'address' | 'city' | 'state' | 'pincode'>>
): Promise<StoredUser | null> {
  const payload: Record<string, unknown> = { updated_at: new Date().toISOString() };
  if (updates.name !== undefined && updates.name !== null) payload.name = updates.name.trim();
  if (updates.phone !== undefined && updates.phone !== null) payload.phone = updates.phone.trim();
  if (updates.address !== undefined) payload.address = updates.address ? updates.address.trim() : null;
  if (updates.city !== undefined) payload.city = updates.city ? updates.city.trim() : null;
  if (updates.state !== undefined) payload.state = updates.state ? updates.state.trim() : null;
  if (updates.pincode !== undefined) payload.pincode = updates.pincode ? updates.pincode.trim() : null;

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('users')
    .update(payload)
    .eq('id', id)
    .select('*')
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data ? mapRow(data as DbUserRow) : null;
}

export function setSessionCookie(res: NextResponse, user: Pick<StoredUser, 'id' | 'email'>): void {
  const token = createSessionToken(user);
  res.cookies.set(getCookieName(), token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: getTtlDays() * 24 * 60 * 60,
  });
}

export function clearSessionCookie(res: NextResponse): void {
  res.cookies.set(getCookieName(), '', {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: 0,
  });
}

export async function getSessionUser(): Promise<PublicUser | null> {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get(getCookieName())?.value;
    const payload = verifySessionToken(token);
    if (!payload) return null;
    const user = await findUserById(payload.sub);
    return user ? toPublicUser(user) : null;
  } catch {
    return null;
  }
}
