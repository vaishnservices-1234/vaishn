'use client';
import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { Eye, EyeOff, Lock, Mail, Phone, ShieldCheck, Sparkles, User } from 'lucide-react';
import { useStore } from '@/lib/store';

function AuthForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next') || '/account';
  const initialMode = searchParams.get('mode') === 'signup' ? 'signup' : 'signin';
  const oauthError = searchParams.get('error');

  const oauthErrorMap: Record<string, string> = {
    google_not_configured: 'Google Sign-In is not configured yet. Add GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET to .env.',
    google_cancelled: 'Google Sign-In was cancelled.',
    google_state_invalid: 'Google Sign-In session expired. Please try again.',
    google_token_failed: 'Could not verify your Google sign-in. Please try again.',
    google_profile_failed: 'Could not fetch your Google profile. Please try again.',
    google_email_unverified: 'Your Google email address must be verified to sign in.',
    google_failed: 'Something went wrong with Google Sign-In. Please try again.',
  };

  const { user, authLoading, signIn, signUp } = useStore();
  const [mode, setMode] = useState<'signin' | 'signup'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPw, setShowPw] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(
    oauthError ? oauthErrorMap[oauthError] || 'Google Sign-In failed. Please try again.' : null
  );

  useEffect(() => {
    if (!authLoading && user) {
      router.replace(nextUrl);
    }
  }, [authLoading, user, router, nextUrl]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    const res =
      mode === 'signin'
        ? await signIn(email, password)
        : await signUp({ name, email, phone, password });

    setSubmitting(false);
    if (!res.ok) {
      setError(res.error || 'Authentication failed.');
      return;
    }
    router.push(nextUrl);
  };

  return (
    <div className="container-x py-12 md:py-20">
      <div className="mx-auto grid max-w-4xl overflow-hidden rounded-2xl border border-gold/30 bg-white shadow-xl md:grid-cols-5">
        {/* Left Brand Panel */}
        <div className="flex flex-col justify-between bg-gradient-to-br from-[#3E1624] via-[#5A2536] to-[#2B0E17] p-8 text-white md:col-span-2">
          <div>
            <p className="inline-flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-gold-light">
              <Sparkles size={13} /> VAISHN Atelier
            </p>
            <h1 className="mt-3 font-display text-3xl font-semibold leading-tight md:text-4xl">
              {mode === 'signin' ? 'Welcome back.' : 'Join the VAISHN circle.'}
            </h1>
            <p className="mt-3 text-sm leading-relaxed text-white/80">
              {mode === 'signin'
                ? 'Sign in to access your saved wishlist, track orders, and enjoy faster checkout.'
                : 'Create your account to save your favourite pieces, manage addresses, and earn store rewards.'}
            </p>
          </div>

          <div className="mt-8 space-y-2.5 border-t border-white/15 pt-6 text-xs text-white/80">
            <div className="flex items-center gap-2">
              <ShieldCheck size={15} className="shrink-0 text-gold-light" />
              <span>Encrypted password &amp; secure session</span>
            </div>
            <div className="flex items-center gap-2">
              <Sparkles size={15} className="shrink-0 text-gold-light" />
              <span>Complimentary shipping over ₹1,499</span>
            </div>
          </div>
        </div>

        {/* Right Form Panel */}
        <div className="p-6 sm:p-8 md:col-span-3 md:p-10">
          <div className="mb-6 flex rounded-xl border border-gold/25 bg-[#FAF6F0] p-1">
            <button
              type="button"
              onClick={() => {
                setMode('signin');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2.5 text-xs font-semibold uppercase tracking-wider transition ${
                mode === 'signin' ? 'bg-burgundy text-white shadow-sm' : 'text-charcoal/70 hover:text-burgundy'
              }`}
            >
              Sign In
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setError(null);
              }}
              className={`flex-1 rounded-lg py-2.5 text-xs font-semibold uppercase tracking-wider transition ${
                mode === 'signup' ? 'bg-burgundy text-white shadow-sm' : 'text-charcoal/70 hover:text-burgundy'
              }`}
            >
              Create Account
            </button>
          </div>

          {error && (
            <div className="mb-5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700">
              {error}
            </div>
          )}

          {/* Google Sign-In */}
          <a
            href={`/api/auth/google?next=${encodeURIComponent(nextUrl)}`}
            className="flex w-full items-center justify-center gap-2.5 rounded-xl border border-gold/40 bg-white py-3 text-sm font-semibold text-charcoal shadow-sm transition hover:border-burgundy hover:bg-[#FAF6F0]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" aria-hidden="true">
              <path
                fill="#4285F4"
                d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
              />
              <path
                fill="#34A853"
                d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
              />
              <path
                fill="#FBBC05"
                d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
              />
              <path
                fill="#EA4335"
                d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
              />
            </svg>
            <span>Continue with Google</span>
          </a>

          <div className="my-5 flex items-center gap-3 text-[11px] uppercase tracking-wider text-charcoal/45">
            <span className="h-px flex-1 bg-gold/25" />
            <span>or</span>
            <span className="h-px flex-1 bg-gold/25" />
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            {mode === 'signup' && (
              <>
                <div>
                  <label className="text-xs font-semibold text-charcoal/80">Full Name</label>
                  <div className="relative mt-1">
                    <User size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal/40" />
                    <input
                      type="text"
                      required
                      minLength={2}
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full rounded-lg border border-gold/40 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-burgundy"
                    />
                  </div>
                </div>

                <div>
                  <label className="text-xs font-semibold text-charcoal/80">Mobile Number</label>
                  <div className="relative mt-1">
                    <Phone size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal/40" />
                    <input
                      type="tel"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+91 98765 43210"
                      className="w-full rounded-lg border border-gold/40 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-burgundy"
                    />
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="text-xs font-semibold text-charcoal/80">Email Address</label>
              <div className="relative mt-1">
                <Mail size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal/40" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="w-full rounded-lg border border-gold/40 bg-white py-2.5 pl-10 pr-3 text-sm outline-none transition focus:border-burgundy"
                />
              </div>
            </div>

            <div>
              <label className="text-xs font-semibold text-charcoal/80">Password</label>
              <div className="relative mt-1">
                <Lock size={16} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-charcoal/40" />
                <input
                  type={showPw ? 'text' : 'password'}
                  required
                  minLength={8}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder={mode === 'signup' ? 'Minimum 8 characters' : 'Enter your password'}
                  className="w-full rounded-lg border border-gold/40 bg-white py-2.5 pl-10 pr-10 text-sm outline-none transition focus:border-burgundy"
                />
                <button
                  type="button"
                  onClick={() => setShowPw(!showPw)}
                  aria-label={showPw ? 'Hide password' : 'Show password'}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-charcoal/50 hover:text-burgundy"
                >
                  {showPw ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="btn-burgundy mt-2 w-full !py-3 text-xs font-semibold uppercase tracking-wider disabled:opacity-60"
            >
              {submitting
                ? mode === 'signin'
                  ? 'Signing In...'
                  : 'Creating Account...'
                : mode === 'signin'
                ? 'Sign In'
                : 'Create Account'}
            </button>
          </form>

          <p className="mt-5 text-center text-xs text-charcoal/60">
            By continuing, you agree to our{' '}
            <Link href="/terms" className="text-burgundy underline underline-offset-2">
              Terms
            </Link>{' '}
            and{' '}
            <Link href="/privacy" className="text-burgundy underline underline-offset-2">
              Privacy Policy
            </Link>
            .
          </p>
        </div>
      </div>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="container-x py-20 text-center text-sm text-charcoal/60">Loading...</div>}>
      <AuthForm />
    </Suspense>
  );
}
