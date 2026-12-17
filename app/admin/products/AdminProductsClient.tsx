'use client';
import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Plus, Search, Pencil, Trash2, Check } from 'lucide-react';
import {
  categoryLabel,
  collectionTagLabel,
  formatPrice,
  Product,
} from '@/lib/data';
import { useAdminUi } from '@/components/admin/AdminShell';
import ProductImage from '@/components/ProductImage';

const PAGE_SIZE = 25;

export default function AdminProductsClient({ initialProducts }: { initialProducts: Product[] }) {
  const { toast, confirm } = useAdminUi();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [q, setQ] = useState('');
  const [category, setCategory] = useState('');
  const [goldOnly, setGoldOnly] = useState('');
  const [collection, setCollection] = useState('');
  const [activeFilter, setActiveFilter] = useState('');
  const [stockFilter, setStockFilter] = useState('');
  const [page, setPage] = useState(1);

  const [editingStockId, setEditingStockId] = useState<string | null>(null);
  const [stockDraft, setStockDraft] = useState<string>('');

  const filtered = useMemo(() => {
    const term = q.trim().toLowerCase();
    return products.filter((p) => {
      if (term && !`${p.name} ${p.sku ?? ''} ${p.slug}`.toLowerCase().includes(term)) return false;
      if (category && p.category !== category) return false;
      if (goldOnly === 'yes' && !p.isGoldPlated) return false;
      if (goldOnly === 'no' && p.isGoldPlated) return false;
      if (collection && !p.collections.includes(collection as Product['collections'][number])) return false;
      if (activeFilter === 'active' && !p.isActive) return false;
      if (activeFilter === 'inactive' && p.isActive) return false;
      if (stockFilter === 'out' && p.stock > 0) return false;
      if (stockFilter === 'low' && (p.stock === 0 || p.stock > 5)) return false;
      if (stockFilter === 'in' && p.stock <= 0) return false;
      return true;
    });
  }, [products, q, category, goldOnly, collection, activeFilter, stockFilter]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  const pageItems = filtered.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE);

  const saveStock = async (p: Product) => {
    const nextStock = Math.max(0, Math.floor(Number(stockDraft)));
    if (!Number.isFinite(nextStock)) {
      setEditingStockId(null);
      return;
    }
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quick: true, stock: nextStock }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed');
      setProducts((prev) => prev.map((x) => (x.id === p.id ? data.product : x)));
      toast(`Stock updated for ${p.name}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to update stock', 'error');
    } finally {
      setEditingStockId(null);
    }
  };

  const toggleActive = async (p: Product) => {
    try {
      const res = await fetch(`/api/admin/products/${p.id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quick: true, isActive: !p.isActive }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Failed');
      setProducts((prev) => prev.map((x) => (x.id === p.id ? data.product : x)));
      toast(`${p.name} marked ${!p.isActive ? 'Active' : 'Inactive'}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to update status', 'error');
    }
  };

  const handleDelete = async (p: Product) => {
    const ok = await confirm({
      title: 'Delete Product',
      message: `Are you sure you want to permanently delete "${p.name}"? Existing order snapshots will remain intact.`,
      confirmLabel: 'Delete Product',
      danger: true,
    });
    if (!ok) return;

    try {
      const res = await fetch(`/api/admin/products/${p.id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data?.error || 'Delete failed');
      setProducts((prev) => prev.filter((x) => x.id !== p.id));
      toast(`Deleted ${p.name}`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to delete product', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-gold-dark">Catalogue</p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-burgundy">
            Products ({filtered.length})
          </h1>
        </div>
        <Link href="/admin/products/new" className="btn-burgundy !py-2.5 !px-5 text-xs font-semibold inline-flex items-center gap-1.5">
          <Plus size={15} /> Add Product
        </Link>
      </div>

      {/* Search & Filters */}
      <div className="rounded-2xl border border-gold/25 bg-white p-4 shadow-sm space-y-3">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
          <div className="relative lg:col-span-2">
            <Search size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-charcoal/40" />
            <input
              value={q}
              onChange={(e) => {
                setQ(e.target.value);
                setPage(1);
              }}
              placeholder="Search name, SKU, slug..."
              className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 pl-9 pr-3 py-2 text-xs outline-none focus:border-burgundy"
            />
          </div>
          <select
            value={category}
            onChange={(e) => {
              setCategory(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-xs outline-none focus:border-burgundy"
          >
            <option value="">All Categories</option>
            {Object.entries(categoryLabel).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <select
            value={goldOnly}
            onChange={(e) => {
              setGoldOnly(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-xs outline-none focus:border-burgundy"
          >
            <option value="">Gold Plated: Any</option>
            <option value="yes">Gold Plated Only</option>
            <option value="no">Non-Gold Plated</option>
          </select>
          <select
            value={collection}
            onChange={(e) => {
              setCollection(e.target.value);
              setPage(1);
            }}
            className="rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-xs outline-none focus:border-burgundy"
          >
            <option value="">All Collections</option>
            {Object.entries(collectionTagLabel).map(([k, v]) => (
              <option key={k} value={k}>
                {v}
              </option>
            ))}
          </select>
          <div className="grid grid-cols-2 gap-2">
            <select
              value={activeFilter}
              onChange={(e) => {
                setActiveFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-2 py-2 text-xs outline-none focus:border-burgundy"
            >
              <option value="">Status: All</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
            </select>
            <select
              value={stockFilter}
              onChange={(e) => {
                setStockFilter(e.target.value);
                setPage(1);
              }}
              className="rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-2 py-2 text-xs outline-none focus:border-burgundy"
            >
              <option value="">Stock: All</option>
              <option value="in">In Stock</option>
              <option value="low">Low (1–5)</option>
              <option value="out">Out of Stock</option>
            </select>
          </div>
        </div>
      </div>

      {/* Mobile Product Cards + Desktop Table */}
      <div className="rounded-2xl border border-gold/25 bg-white shadow-sm overflow-hidden">
        {/* Mobile Cards */}
        <div className="md:hidden divide-y divide-gold/15">
          {pageItems.length === 0 ? (
            <p className="py-12 text-center text-xs text-charcoal/60">No products match your filters.</p>
          ) : (
            pageItems.map((p) => (
              <div key={p.id} className="p-4 space-y-3 text-xs">
                <div className="flex gap-3">
                  <div className="h-16 w-14 shrink-0 overflow-hidden rounded-lg bg-ivory-deep border border-gold/15">
                    <ProductImage product={p} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/admin/products/${p.id}/edit`}
                      className="font-semibold text-sm text-charcoal hover:text-burgundy line-clamp-1"
                    >
                      {p.name}
                    </Link>
                    <p className="text-[11px] text-charcoal/55 mt-0.5">
                      {categoryLabel[p.category]}
                      {p.isGoldPlated ? ' · Gold Plated' : ''}
                    </p>
                    <div className="mt-1 flex items-baseline gap-2">
                      <span className="font-bold text-burgundy text-sm">{formatPrice(p.price)}</span>
                      <span className="text-charcoal/45 line-through">{formatPrice(p.mrp)}</span>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <div className="flex items-center gap-2">
                    {editingStockId === p.id ? (
                      <div className="flex items-center gap-1">
                        <input
                          type="number"
                          min={0}
                          autoFocus
                          value={stockDraft}
                          onChange={(e) => setStockDraft(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter') void saveStock(p);
                            if (e.key === 'Escape') setEditingStockId(null);
                          }}
                          className="w-16 rounded border border-burgundy px-2 py-1 text-xs outline-none"
                        />
                        <button
                          onClick={() => void saveStock(p)}
                          className="rounded bg-burgundy p-1.5 text-white"
                          aria-label="Save stock"
                        >
                          <Check size={14} />
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => {
                          setEditingStockId(p.id);
                          setStockDraft(String(p.stock));
                        }}
                        className={`rounded-full px-3 py-1 text-[11px] font-semibold border ${
                          p.stock === 0
                            ? 'bg-red-50 text-red-700 border-red-200'
                            : p.stock <= 5
                            ? 'bg-amber-50 text-amber-800 border-amber-200'
                            : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                        }`}
                      >
                        Stock: {p.stock}
                      </button>
                    )}

                    <button
                      onClick={() => void toggleActive(p)}
                      className={`rounded-full px-3 py-1 text-[11px] font-semibold ${
                        p.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-charcoal/10 text-charcoal/60'
                      }`}
                    >
                      {p.isActive ? 'Active' : 'Inactive'}
                    </button>
                  </div>

                  <div className="flex items-center gap-2">
                    <Link
                      href={`/admin/products/${p.id}/edit`}
                      className="rounded-xl border border-gold/30 px-3 py-1.5 text-xs font-semibold text-charcoal hover:border-burgundy hover:text-burgundy inline-flex items-center gap-1"
                    >
                      <Pencil size={13} /> Edit
                    </Link>
                    <button
                      onClick={() => void handleDelete(p)}
                      className="rounded-xl border border-red-200 p-2 text-red-700 hover:bg-red-50"
                      aria-label={`Delete ${p.name}`}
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
                <th className="py-3 pl-4 pr-3">Product</th>
                <th className="py-3 px-3">Category</th>
                <th className="py-3 px-3">Price / MRP</th>
                <th className="py-3 px-3">Stock</th>
                <th className="py-3 px-3">Status</th>
                <th className="py-3 pl-3 pr-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gold/15">
              {pageItems.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-charcoal/60">
                    No products match your filters.
                  </td>
                </tr>
              ) : (
                pageItems.map((p) => (
                  <tr key={p.id} className="hover:bg-[#FAF6F0]/40">
                    <td className="py-3 pl-4 pr-3">
                      <div className="flex items-center gap-3">
                        <div className="h-12 w-10 shrink-0 overflow-hidden rounded-lg bg-ivory-deep border border-gold/15">
                          <ProductImage product={p} />
                        </div>
                        <div className="min-w-0">
                          <Link
                            href={`/admin/products/${p.id}/edit`}
                            className="font-semibold text-charcoal hover:text-burgundy line-clamp-1"
                          >
                            {p.name}
                          </Link>
                          <p className="text-[11px] text-charcoal/50 font-mono">
                            {p.sku || p.slug}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="py-3 px-3">
                      <span>{categoryLabel[p.category]}</span>
                      {p.isGoldPlated && (
                        <span className="ml-1.5 rounded-full bg-gold/20 px-2 py-0.5 text-[10px] font-semibold text-gold-dark">
                          Gold Plated
                        </span>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <span className="font-bold text-burgundy">{formatPrice(p.price)}</span>{' '}
                      <span className="text-charcoal/45 line-through">{formatPrice(p.mrp)}</span>
                    </td>
                    <td className="py-3 px-3">
                      {editingStockId === p.id ? (
                        <div className="flex items-center gap-1">
                          <input
                            type="number"
                            min={0}
                            autoFocus
                            value={stockDraft}
                            onChange={(e) => setStockDraft(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter') void saveStock(p);
                              if (e.key === 'Escape') setEditingStockId(null);
                            }}
                            className="w-16 rounded border border-burgundy px-2 py-1 text-xs outline-none"
                          />
                          <button
                            onClick={() => void saveStock(p)}
                            className="rounded bg-burgundy p-1 text-white"
                            aria-label="Save stock"
                          >
                            <Check size={12} />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => {
                            setEditingStockId(p.id);
                            setStockDraft(String(p.stock));
                          }}
                          title="Click to quick edit stock"
                          className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold border transition hover:border-burgundy ${
                            p.stock === 0
                              ? 'bg-red-50 text-red-700 border-red-200'
                              : p.stock <= 5
                              ? 'bg-amber-50 text-amber-800 border-amber-200'
                              : 'bg-emerald-50 text-emerald-800 border-emerald-200'
                          }`}
                        >
                          {p.stock}
                        </button>
                      )}
                    </td>
                    <td className="py-3 px-3">
                      <button
                        onClick={() => void toggleActive(p)}
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                          p.isActive ? 'bg-emerald-100 text-emerald-800' : 'bg-charcoal/10 text-charcoal/60'
                        }`}
                      >
                        {p.isActive ? 'Active' : 'Inactive'}
                      </button>
                    </td>
                    <td className="py-3 pl-3 pr-4 text-right">
                      <div className="inline-flex items-center gap-1.5">
                        <Link
                          href={`/admin/products/${p.id}/edit`}
                          className="rounded-lg border border-gold/30 p-1.5 text-charcoal hover:border-burgundy hover:text-burgundy"
                          aria-label={`Edit ${p.name}`}
                        >
                          <Pencil size={14} />
                        </Link>
                        <button
                          onClick={() => void handleDelete(p)}
                          className="rounded-lg border border-red-200 p-1.5 text-red-700 hover:bg-red-50"
                          aria-label={`Delete ${p.name}`}
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination */}
        {totalPages > 1 && (
          <div className="flex items-center justify-between border-t border-gold/20 px-4 py-3 text-xs">
            <span className="text-charcoal/60">
              Page {safePage} of {totalPages}
            </span>
            <div className="flex gap-2">
              <button
                disabled={safePage <= 1}
                onClick={() => setPage((x) => Math.max(1, x - 1))}
                className="rounded-lg border border-gold/30 px-3 py-1 disabled:opacity-40"
              >
                Previous
              </button>
              <button
                disabled={safePage >= totalPages}
                onClick={() => setPage((x) => Math.min(totalPages, x + 1))}
                className="rounded-lg border border-gold/30 px-3 py-1 disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
