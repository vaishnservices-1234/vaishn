'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, ReactNode, useCallback, useContext, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  ShoppingBag,
  Tag,
  LogOut,
  ExternalLink,
  Menu,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';

interface ToastItem {
  id: number;
  type: 'success' | 'error';
  message: string;
}

interface ConfirmOpts {
  title: string;
  message: string;
  confirmLabel?: string;
  danger?: boolean;
}

interface AdminUiCtx {
  toast: (message: string, type?: 'success' | 'error') => void;
  confirm: (opts: ConfirmOpts) => Promise<boolean>;
}

const AdminUiContext = createContext<AdminUiCtx | null>(null);

export function useAdminUi(): AdminUiCtx {
  const ctx = useContext(AdminUiContext);
  if (!ctx) throw new Error('useAdminUi must be used inside AdminShell');
  return ctx;
}

const navItems = [
  { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
  { href: '/admin/products', label: 'Products', icon: Package },
  { href: '/admin/orders', label: 'Orders', icon: ShoppingBag },
  { href: '/admin/coupons', label: 'Coupons', icon: Tag },
];

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [confirmState, setConfirmState] = useState<{
    opts: ConfirmOpts;
    resolve: (v: boolean) => void;
  } | null>(null);

  const toast = useCallback((message: string, type: 'success' | 'error' = 'success') => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev, { id, type, message }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3500);
  }, []);

  const confirm = useCallback((opts: ConfirmOpts) => {
    return new Promise<boolean>((resolve) => {
      setConfirmState({ opts, resolve });
    });
  }, []);

  const handleLogout = async () => {
    await fetch('/api/admin/logout', { method: 'POST' }).catch(() => {});
    router.push('/auth?next=/admin');
    router.refresh();
  };

  const isAuthPage =
    pathname === '/admin/login' ||
    pathname === '/admin/signup' ||
    pathname === '/admin/unauthorized';

  const sidebarContent = (
    <div className="flex h-full flex-col bg-white border-r border-gold/25">
      <div className="flex items-center justify-between border-b border-gold/20 px-5 py-5">
        <Link href="/admin" className="flex items-center gap-2.5" onClick={() => setDrawerOpen(false)}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/logo.svg" alt="VAISHN" className="h-8 w-8 object-contain" style={{ mixBlendMode: 'multiply' }} />
          <div>
            <span className="font-brand text-xl font-semibold tracking-[0.2em] text-burgundy block leading-none">
              VAISHN
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-widest text-gold-dark">
              Admin Studio
            </span>
          </div>
        </Link>
        <button
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden rounded-lg p-1.5 text-charcoal/60 hover:bg-ivory"
          aria-label="Close menu"
        >
          <X size={20} />
        </button>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {navItems.map((item) => {
          const active =
            item.href === '/admin'
              ? pathname === '/admin'
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setDrawerOpen(false)}
              className={`flex items-center gap-3 rounded-xl px-3.5 py-2.5 text-sm font-medium transition ${
                active
                  ? 'bg-burgundy text-white shadow-sm'
                  : 'text-charcoal/80 hover:bg-[#FAF6F0] hover:text-burgundy'
              }`}
            >
              <Icon size={18} />
              <span>{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-gold/20 p-3 space-y-1.5">
        <Link
          href="/"
          target="_blank"
          className="flex items-center justify-between rounded-xl px-3.5 py-2.5 text-xs font-semibold text-charcoal/80 hover:bg-[#FAF6F0] hover:text-burgundy transition"
        >
          <span>View Storefront</span>
          <ExternalLink size={14} />
        </Link>
        <button
          onClick={handleLogout}
          className="flex w-full items-center gap-2.5 rounded-xl px-3.5 py-2.5 text-xs font-semibold text-red-700 hover:bg-red-50 transition"
        >
          <LogOut size={15} />
          <span>Sign Out</span>
        </button>
      </div>
    </div>
  );

  return (
    <AdminUiContext.Provider value={{ toast, confirm }}>
      {isAuthPage ? (
        <div className="min-h-screen bg-[#FAF6F0] text-charcoal">{children}</div>
      ) : (
        <div className="min-h-screen bg-[#FAF6F0] text-charcoal flex flex-col lg:flex-row">
          {/* Desktop Sidebar */}
          <aside className="hidden lg:block w-64 shrink-0 sticky top-0 h-screen">
            {sidebarContent}
          </aside>

          {/* Mobile Top Bar */}
          <header className="lg:hidden sticky top-0 z-30 flex h-14 items-center justify-between border-b border-gold/25 bg-white px-4">
            <button
              onClick={() => setDrawerOpen(true)}
              aria-label="Open admin menu"
              className="rounded-lg p-2 text-burgundy hover:bg-[#FAF6F0]"
            >
              <Menu size={22} />
            </button>
            <span className="font-brand text-xl font-semibold tracking-[0.18em] text-burgundy">
              VAISHN ADMIN
            </span>
            <Link href="/" target="_blank" className="text-xs font-semibold text-gold-dark">
              Store
            </Link>
          </header>

          {/* Mobile Drawer */}
          {drawerOpen && (
            <div className="fixed inset-0 z-50 lg:hidden">
              <div className="absolute inset-0 bg-charcoal/50" onClick={() => setDrawerOpen(false)} />
              <div className="relative h-full w-72 max-w-[85vw]">{sidebarContent}</div>
            </div>
          )}

          {/* Main Content */}
          <main className="flex-1 min-w-0 p-4 sm:p-6 lg:p-8">{children}</main>
        </div>
      )}

      {/* Toasts */}
      <div
        className="fixed bottom-4 left-4 right-4 sm:left-auto sm:right-4 z-[80] space-y-2 sm:max-w-sm"
        style={{ paddingBottom: 'env(safe-area-inset-bottom, 0px)' }}
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`flex items-center gap-2.5 rounded-xl border px-4 py-3 text-xs font-semibold shadow-lg ${
              t.type === 'success'
                ? 'border-emerald-200 bg-emerald-50 text-emerald-900'
                : 'border-red-200 bg-red-50 text-red-900'
            }`}
          >
            {t.type === 'success' ? <CheckCircle2 size={16} /> : <AlertCircle size={16} />}
            <span>{t.message}</span>
          </div>
        ))}
      </div>

      {/* Confirm Dialog */}
      {confirmState && (
        <div className="fixed inset-0 z-[90] flex items-center justify-center bg-charcoal/50 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-2xl border border-gold/30 bg-white p-6 shadow-2xl">
            <h3 className="font-display text-2xl font-semibold text-burgundy">
              {confirmState.opts.title}
            </h3>
            <p className="mt-2 text-sm text-charcoal/75">{confirmState.opts.message}</p>
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => {
                  confirmState.resolve(false);
                  setConfirmState(null);
                }}
                className="rounded-xl border border-gold/40 px-4 py-2 text-xs font-semibold text-charcoal hover:bg-[#FAF6F0]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  confirmState.resolve(true);
                  setConfirmState(null);
                }}
                className={`rounded-xl px-4 py-2 text-xs font-semibold text-white ${
                  confirmState.opts.danger ? 'bg-red-700 hover:bg-red-800' : 'bg-burgundy hover:bg-burgundy-dark'
                }`}
              >
                {confirmState.opts.confirmLabel || 'Confirm'}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminUiContext.Provider>
  );
}
