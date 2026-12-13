import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ShieldAlert } from 'lucide-react';
import { getSessionUser } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function AdminUnauthorizedPage() {
  const user = await getSessionUser();
  if (!user) redirect('/auth?next=/admin');
  if (user.admin) redirect('/admin');

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-12 bg-[#FAF6F0]">
      <div className="w-full max-w-md rounded-3xl border border-gold/30 bg-white p-8 shadow-xl text-center">
        <div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl bg-red-50 border border-red-200 text-red-700">
          <ShieldAlert size={26} />
        </div>
        <h1 className="font-display text-3xl font-semibold text-burgundy">Admin Access Required</h1>
        <p className="mt-2 text-sm text-charcoal/70">
          You are signed in as <strong className="text-charcoal">{user.email}</strong>, which does not have admin access.
        </p>
        <p className="mt-2 text-xs text-charcoal/55">
          Ask the owner to set <code className="font-mono">admin = true</code> for this email in Supabase → <code className="font-mono">users</code> table.
        </p>
        <div className="mt-6 flex flex-col gap-2.5">
          <Link href="/" className="btn-burgundy w-full !py-3 text-sm font-semibold">
            Back to Storefront
          </Link>
          <Link
            href="/account"
            className="btn-outline w-full !py-3 text-sm font-semibold block"
          >
            Go to Account (Sign Out)
          </Link>
        </div>
      </div>
    </div>
  );
}
