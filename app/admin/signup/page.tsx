import { redirect } from 'next/navigation';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminSignupRedirect() {
  const user = await getSessionUser();
  if (user?.admin) redirect('/admin');
  if (user && !user.admin) redirect('/admin/unauthorized');
  redirect('/auth?next=/admin');
}
