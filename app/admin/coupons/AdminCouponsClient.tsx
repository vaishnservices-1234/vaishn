'use client';
import { useMemo, useState } from 'react';
import { Pencil, Plus, Search, Tag, Trash2, X } from 'lucide-react';
import { formatPrice } from '@/lib/data';
import { useAdminUi } from '@/components/admin/AdminShell';

export interface DbCouponRow {
  code: string;
  pct: number | null;
  flat: number | null;
  min_subtotal: number;
  max_uses: number | null;
  used_count: number;
  active: boolean;
}

export default function AdminCouponsClient({ initialCoupons }: { initialCoupons: DbCouponRow[] }) {
  const { toast, confirm } = useAdminUi();
  const [coupons, setCoupons] = useState<DbCouponRow[]>(initialCoupons);
  const [q, setQ] = useState('');

  // Form state
  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [code, setCode] = useState('');
  const [type, setType] = useState<'pct' | 'flat'>('pct');
  const [value, setValue] = useState('10');
  const [minSubtotal, setMinSubtotal] = useState('0');
  const [maxUses, setMaxUses] = useState('');
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);

  const filtered = useMemo(() => {
    const term = q.trim().toUpperCase();
    if (!term) return coupons;
    return coupons.filter((c) => c.code.includes(term));
  }, [coupons, q]);

  const resetForm = () => {
    setEditingCode(null);
    setCode('');
    setType('pct');
    setValue('10');
    setMinSubtotal('0');
    setMaxUses('');
    setActive(true);
  };

  const startEdit = (c: DbCouponRow) => {
    setEditingCode(c.code);
    setCode(c.code);
    if (c.pct !== null) {
      setType('pct');
      setValue(String(c.pct));
    } else {
      setType('flat');
      setValue(String(c.flat ?? 0));
    }
    setMinSubtotal(String(c.min_subtotal ?? 0));
    setMaxUses(c.max_uses !== null && c.max_uses !== undefined ? String(c.max_uses) : '');
    setActive(c.active);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        code: code.trim().toUpperCase(),
        type,
        value: Number(value),
        minSubtotal: Number(minSubtotal),
        maxUses: maxUses.trim() === '' ? null : Number(maxUses),
        active,
      };

      const res = await fetch(
        editingCode ? `/api/admin/coupons/${encodeURIComponent(editingCode)}` : '/api/admin/coupons',
        {
          method: editingCode ? 'PATCH' : 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Unable to save coupon');

      const saved = data.coupon as DbCouponRow;
      if (editingCode) {
        setCoupons((prev) => prev.map((c) => (c.code === editingCode ? saved : c)));
        toast(`Updated coupon ${saved.code}`);
      } else {
        setCoupons((prev) => [...prev, saved].sort((a, b) => a.code.localeCompare(b.code)));
        toast(`Created coupon ${saved.code}`);
      }
      resetForm();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to save coupon', 'error');
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (c: DbCouponRow) => {
    try {
      const res = await fetch(`/api/admin/coupons/${encodeURIComponent(c.code)}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quick: true, active: !c.active }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Update failed');
      setCoupons((prev) => prev.map((x) => (x.code === c.code ? data.coupon : x)));
      toast(`${c.code} marked ${!c.active ? 'Active' : 'Inactive'}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to update coupon', 'error');
    }
  };

  const handleDelete = async (c: DbCouponRow) => {
    const ok = await confirm({
      title: 'Delete Coupon',
      message: `Delete coupon "${c.code}"? Past orders using this code will not be affected.`,
      confirmLabel: 'Delete Coupon',
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/admin/coupons/${encodeURIComponent(c.code)}`, {
        method: 'DELETE',
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Delete failed');
      setCoupons((prev) => prev.filter((x) => x.code !== c.code));
      if (editingCode === c.code) resetForm();
      toast(`Deleted coupon ${c.code}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to delete coupon', 'error');
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">Promotions</p>
        <h1 className="font-display text-3xl sm:text-4xl font-semibold text-burgundy">
          Coupons ({coupons.length})
        </h1>
      </div>

      <div className="grid gap-6 lg:grid-cols-12">
        {/* Left: Create / Edit Coupon Form */}
        <form
          onSubmit={handleSubmit}
          className="lg:col-span-4 rounded-2xl border border-gold/25 bg-white p-5 shadow-sm space-y-4 h-fit"
        >
          <div className="flex items-center justify-between border-b border-gold/15 pb-3">
            <h2 className="font-display text-xl font-semibold text-burgundy flex items-center gap-2">
              <Tag size={17} />
              {editingCode ? `Edit ${editingCode}` : 'Create Coupon'}
            </h2>
            {editingCode && (
              <button
                type="button"
                onClick={resetForm}
                className="text-xs font-semibold text-charcoal/60 hover:text-burgundy inline-flex items-center gap-1"
              >
                <X size={13} /> Cancel
              </button>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1">Coupon Code *</label>
            <input
              required
              disabled={Boolean(editingCode)}
              value={code}
              onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, ''))}
              placeholder="e.g. FESTIVE15"
              className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm font-mono uppercase outline-none focus:border-burgundy disabled:opacity-60"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Discount Type</label>
              <select
                value={type}
                onChange={(e) => setType(e.target.value as 'pct' | 'flat')}
                className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy"
              >
                <option value="pct">Percentage (%)</option>
                <option value="flat">Flat Amount (₹)</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">
                {type === 'pct' ? 'Percent (1–90)' : 'Amount (₹)'} *
              </label>
              <input
                type="number"
                required
                min={1}
                max={type === 'pct' ? 90 : undefined}
                value={value}
                onChange={(e) => setValue(e.target.value)}
                className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold mb-1">Min. Subtotal (₹)</label>
              <input
                type="number"
                min={0}
                value={minSubtotal}
                onChange={(e) => setMinSubtotal(e.target.value)}
                className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold mb-1">Max Uses</label>
              <input
                type="number"
                min={1}
                value={maxUses}
                onChange={(e) => setMaxUses(e.target.value)}
                placeholder="Unlimited"
                className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy"
              />
            </div>
          </div>
          <p className="-mt-2 text-[11px] text-charcoal/55">
            Set Min. Subtotal to 0 for no minimum; leave Max Uses blank for unlimited uses.
          </p>

          <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer pt-1">
            <input
              type="checkbox"
              checked={active}
              onChange={(e) => setActive(e.target.checked)}
              className="h-4 w-4 accent-[#5A2536]"
            />
            <span>Active (customers can apply at checkout)</span>
          </label>

          <button
            type="submit"
            disabled={saving}
            className="btn-burgundy w-full !py-2.5 text-xs font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-50"
          >
            <Plus size={14} />
            {saving ? 'Saving...' : editingCode ? 'Save Changes' : 'Create Coupon'}
          </button>
        </form>

        {/* Right: Coupons List */}
        <div className="lg:col-span-8 space-y-4">
          <div className="rounded-2xl border border-gold/25 bg-white p-4 shadow-sm">
            <div className="relative">
              <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-charcoal/40" />
              <input
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="Search coupon code..."
                className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 pl-9 pr-3 py-2 text-xs uppercase outline-none focus:border-burgundy"
              />
            </div>
          </div>

          <div className="rounded-2xl border border-gold/25 bg-white shadow-sm overflow-hidden">
            {/* Mobile Cards */}
            <div className="md:hidden divide-y divide-gold/15">
              {filtered.length === 0 ? (
                <p className="py-12 text-center text-xs text-charcoal/60">No coupons found.</p>
              ) : (
                filtered.map((c) => (
                  <div key={c.code} className="p-4 space-y-2.5 text-xs">
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-block rounded-lg border border-gold/30 bg-[#FAF6F0] px-2.5 py-1 font-mono font-bold text-burgundy">
                        {c.code}
                      </span>
                      <span className="font-bold text-sm text-charcoal">
                        {c.pct !== null ? `${c.pct}% off` : `${formatPrice(c.flat ?? 0)} off`}
                      </span>
                    </div>
                    <div className="flex items-center justify-between gap-2 pt-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-charcoal/65">
                          Min: {c.min_subtotal > 0 ? formatPrice(c.min_subtotal) : 'None'}
                        </span>
                        <span className="rounded-full bg-[#FAF6F0] border border-gold/25 px-2 py-0.5 text-[11px] font-semibold text-charcoal">
                          Used: {c.used_count ?? 0} / {c.max_uses ?? '∞'}
                        </span>
                        <button
                          onClick={() => void toggleActive(c)}
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                            c.active ? 'bg-emerald-100 text-emerald-800' : 'bg-charcoal/10 text-charcoal/60'
                          }`}
                        >
                          {c.active ? 'Active' : 'Inactive'}
                        </button>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() => startEdit(c)}
                          className="rounded-lg border border-gold/30 p-2 text-charcoal hover:border-burgundy hover:text-burgundy"
                          aria-label={`Edit ${c.code}`}
                        >
                          <Pencil size={14} />
                        </button>
                        <button
                          onClick={() => void handleDelete(c)}
                          className="rounded-lg border border-red-200 p-2 text-red-700 hover:bg-red-50"
                          aria-label={`Delete ${c.code}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Desktop Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-gold/20 bg-[#FAF6F0]/70 text-charcoal/60 uppercase">
                  <tr>
                    <th className="py-3 pl-4 pr-3">Code</th>
                    <th className="py-3 px-3">Discount</th>
                    <th className="py-3 px-3">Min. Subtotal</th>
                    <th className="py-3 px-3">Usage</th>
                    <th className="py-3 px-3">Status</th>
                    <th className="py-3 pl-3 pr-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gold/15">
                  {filtered.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="py-12 text-center text-charcoal/60">
                        No coupons found.
                      </td>
                    </tr>
                  ) : (
                    filtered.map((c) => {
                      const limitReached = c.max_uses !== null && (c.used_count ?? 0) >= c.max_uses;
                      return (
                      <tr key={c.code} className="hover:bg-[#FAF6F0]/40">
                        <td className="py-3 pl-4 pr-3">
                          <span className="inline-block rounded-lg border border-gold/30 bg-[#FAF6F0] px-2.5 py-1 font-mono font-bold text-burgundy">
                            {c.code}
                          </span>
                        </td>
                        <td className="py-3 px-3 font-semibold text-charcoal">
                          {c.pct !== null ? `${c.pct}% off` : `${formatPrice(c.flat ?? 0)} off`}
                        </td>
                        <td className="py-3 px-3 text-charcoal/70">
                          {c.min_subtotal > 0 ? formatPrice(c.min_subtotal) : 'No minimum'}
                        </td>
                        <td className="py-3 px-3">
                          <span className="font-mono font-semibold text-charcoal">
                            {c.used_count ?? 0} / {c.max_uses ?? '∞'}
                          </span>
                          {limitReached && (
                            <span className="ml-1.5 rounded-full bg-amber-100 px-2 py-0.5 text-[10px] font-semibold text-amber-900">
                              Limit reached
                            </span>
                          )}
                        </td>
                        <td className="py-3 px-3">
                          <button
                            onClick={() => void toggleActive(c)}
                            className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                              c.active ? 'bg-emerald-100 text-emerald-800' : 'bg-charcoal/10 text-charcoal/60'
                            }`}
                          >
                            {c.active ? 'Active' : 'Inactive'}
                          </button>
                        </td>
                        <td className="py-3 pl-3 pr-4 text-right">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              onClick={() => startEdit(c)}
                              className="rounded-lg border border-gold/30 p-1.5 text-charcoal hover:border-burgundy hover:text-burgundy"
                              aria-label={`Edit ${c.code}`}
                            >
                              <Pencil size={14} />
                            </button>
                            <button
                              onClick={() => void handleDelete(c)}
                              className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                              aria-label={`Delete ${c.code}`}
                            >
                              <Trash2 size={14} />
                            </button>
                          </div>
                        </td>
                      </tr>
                    );})
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
