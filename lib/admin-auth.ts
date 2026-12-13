import { redirect } from 'next/navigation';
import { NextResponse } from 'next/server';
import { getSessionUser } from './auth';

export interface AdminUser {
  id: string;
  name: string;
  email: string;
}

export async function getAdmin(): Promise<AdminUser | null> {
  const user = await getSessionUser();
  if (!user || !user.admin) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}

export async function requireAdmin(): Promise<AdminUser> {
  const user = await getSessionUser();
  if (!user) {
    redirect('/auth?next=/admin');
  }
  if (!user.admin) {
    redirect('/admin/unauthorized');
  }
  return {
    id: user.id,
    name: user.name,
    email: user.email,
  };
}

export async function assertAdmin(): Promise<{ admin: AdminUser } | { error: NextResponse }> {
  const user = await getSessionUser();
  if (!user) {
    return { error: NextResponse.json({ error: 'Unauthorized' }, { status: 401 }) };
  }
  if (!user.admin) {
    return { error: NextResponse.json({ error: 'Forbidden — admin access required.' }, { status: 403 }) };
  }
  return {
    admin: {
      id: user.id,
      name: user.name,
      email: user.email,
    },
  };
}
