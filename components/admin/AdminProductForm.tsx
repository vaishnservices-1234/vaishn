'use client';
import { useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { ArrowLeft, ChevronLeft, ChevronRight, GripVertical, Link as LinkIcon, Trash2, Upload } from 'lucide-react';
import {
  Category,
  categoryLabel,
  CollectionTag,
  collectionTagLabel,
  discountPct,
  Gender,
  genderLabel,
  Product,
  Style,
  styleLabel,
  subCategoriesByCategory,
  Tone,
  toneLabel,
} from '@/lib/data';
import { ProductFormSchema } from '@/lib/product-schema';
import { CatalogProvider } from '@/lib/catalog-context';
import { StoreProvider } from '@/lib/store';
import ProductCard from '@/components/ProductCard';
import { useAdminUi } from './AdminShell';

function slugify(s: string): string {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '');
}

async function compressImage(file: File): Promise<Blob> {
  return new Promise((resolve) => {
    const img = new Image();
    const url = URL.createObjectURL(file);
    img.onload = () => {
      URL.revokeObjectURL(url);
      const maxDim = 1600;
      let { width, height } = img;
      if (width > maxDim || height > maxDim) {
        if (width > height) {
          height = Math.round((height * maxDim) / width);
          width = maxDim;
        } else {
          width = Math.round((width * maxDim) / height);
          height = maxDim;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(file);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      canvas.toBlob(
        (blob) => {
          resolve(blob || file);
        },
        'image/jpeg',
        0.85
      );
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      resolve(file);
    };
    img.src = url;
  });
}

export default function AdminProductForm({ initial }: { initial?: Product }) {
  const router = useRouter();
  const { toast } = useAdminUi();
  const isEdit = Boolean(initial);

  const [name, setName] = useState(initial?.name ?? '');
  const [slug, setSlug] = useState(initial?.slug ?? '');
  const [slugEdited, setSlugEdited] = useState(Boolean(initial));
  const [sku, setSku] = useState(initial?.sku ?? '');
  const [category, setCategory] = useState<Category>(initial?.category ?? 'jewellery');
  const [subCategory, setSubCategory] = useState<string>(initial?.subCategory ?? 'earrings');
  const [isGoldPlated, setIsGoldPlated] = useState(initial?.isGoldPlated ?? false);
  const [gender, setGender] = useState<Gender>(initial?.gender ?? 'women');
  const [style, setStyle] = useState<Style>(initial?.style ?? 'minimal');
  const [material, setMaterial] = useState(initial?.material ?? 'Brass');
  const [colour, setColour] = useState(initial?.colour ?? 'Gold');
  const [tone, setTone] = useState<Tone>(initial?.tone ?? 'gold');
  const [price, setPrice] = useState<string>(String(initial?.price ?? 999));
  const [mrp, setMrp] = useState<string>(String(initial?.mrp ?? 1999));
  const [stock, setStock] = useState<string>(String(initial?.stock ?? 10));
  const [weightGrams, setWeightGrams] = useState<string>(String(initial?.weightGrams ?? 50));
  const [description, setDescription] = useState(initial?.description ?? '');
  const [collections, setCollections] = useState<CollectionTag[]>(initial?.collections ?? []);
  const [isNew, setIsNew] = useState(initial?.isNew ?? true);
  const [bestseller, setBestseller] = useState(initial?.bestseller ?? false);
  const [isActive, setIsActive] = useState(initial?.isActive ?? true);
  const [rating, setRating] = useState<string>(String(initial?.rating ?? 4.5));
  const [reviews, setReviews] = useState<string>(String(initial?.reviews ?? 0));
  const [images, setImages] = useState<string[]>(initial?.images ?? []);

  const [urlInput, setUrlInput] = useState('');
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [dragIdx, setDragIdx] = useState<number | null>(null);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slugEdited) {
      setSlug(slugify(val));
    }
  };

  const toggleCollection = (tag: CollectionTag) => {
    setCollections((prev) => (prev.includes(tag) ? prev.filter((x) => x !== tag) : [...prev, tag]));
  };

  const handleFiles = async (fileList: FileList | null) => {
    if (!fileList || fileList.length === 0) return;
    setUploading(true);
    try {
      const uploaded: string[] = [];
      for (const file of Array.from(fileList)) {
        const compressed = await compressImage(file);
        const res = await fetch('/api/admin/upload-url', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            filename: file.name.replace(/\.[^.]+$/, '.jpg'),
            contentType: 'image/jpeg',
          }),
        });
        const data = await res.json();
        if (!res.ok || !data.signedUrl || !data.publicUrl) {
          throw new Error(data?.error || 'Failed to get signed upload URL');
        }

        const putRes = await fetch(data.signedUrl, {
          method: 'PUT',
          headers: { 'Content-Type': 'image/jpeg' },
          body: compressed,
        });
        if (!putRes.ok) {
          throw new Error('Failed to upload image to storage');
        }
        uploaded.push(data.publicUrl);
      }
      setImages((prev) => [...prev, ...uploaded]);
      toast(`Uploaded ${uploaded.length} image(s)`);
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Image upload failed', 'error');
    } finally {
      setUploading(false);
    }
  };

  const addImageUrl = () => {
    const clean = urlInput.trim();
    if (!clean) return;
    try {
      new URL(clean);
      setImages((prev) => [...prev, clean]);
      setUrlInput('');
    } catch {
      toast('Please enter a valid image URL', 'error');
    }
  };

  const moveImage = (from: number, to: number) => {
    if (from === to || to < 0 || to >= images.length) return;
    setImages((prev) => {
      const next = [...prev];
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item);
      return next;
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const payload = {
      name,
      slug,
      sku: sku.trim() || null,
      category,
      subCategory: subCategory || null,
      isGoldPlated,
      gender,
      style,
      material,
      colour,
      tone,
      price: Number(price),
      mrp: Number(mrp),
      stock: Number(stock),
      weightGrams: Number(weightGrams),
      description,
      collections,
      isNew,
      bestseller,
      isActive,
      rating: Number(rating),
      reviews: Number(reviews),
      images,
    };

    const parsed = ProductFormSchema.safeParse(payload);
    if (!parsed.success) {
      toast(parsed.error.issues[0]?.message || 'Please check product fields', 'error');
      return;
    }

    setSaving(true);
    try {
      const res = await fetch(isEdit ? `/api/admin/products/${initial!.id}` : '/api/admin/products', {
        method: isEdit ? 'PATCH' : 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data?.error || 'Failed to save product');
      }
      toast(isEdit ? 'Product updated!' : 'Product created!');
      router.push('/admin/products');
      router.refresh();
    } catch (err) {
      toast(err instanceof Error ? err.message : 'Unable to save product', 'error');
    } finally {
      setSaving(false);
    }
  };

  const numPrice = Math.max(0, Math.round(Number(price) || 0));
  const numMrp = Math.max(0, Math.round(Number(mrp) || 0));
  const liveDiscount = numMrp > 0 ? discountPct({ price: numPrice, mrp: numMrp }) : 0;

  const previewProduct: Product = {
    id: initial?.id ?? 'preview',
    slug: slug || 'preview',
    sku: sku || null,
    name: name || 'Sample VAISHN Piece',
    category,
    subCategory: subCategory || null,
    isGoldPlated,
    style,
    material: material || 'Brass',
    colour: colour || 'Gold',
    tone,
    price: numPrice || 999,
    mrp: Math.max(numPrice || 999, numMrp || 1999),
    rating: Math.min(5, Math.max(0, Number(rating) || 4.5)),
    reviews: Math.max(0, Math.floor(Number(reviews) || 0)),
    collections,
    bestseller,
    isNew,
    isActive,
    gender,
    stock: Math.max(0, Math.floor(Number(stock) || 0)),
    weightGrams: Math.max(1, Math.floor(Number(weightGrams) || 100)),
    description,
    images,
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <Link href="/admin/products" className="inline-flex items-center gap-1.5 text-xs font-semibold text-burgundy hover:underline mb-2">
            <ArrowLeft size={14} /> Back to Products
          </Link>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-burgundy">
            {isEdit ? `Edit: ${initial!.name}` : 'Add New Product'}
          </h1>
        </div>
      </div>

      <form onSubmit={handleSubmit} className="grid gap-6 lg:grid-cols-12">
        {/* Left: Form Fields */}
        <div className="lg:col-span-8 space-y-6">
          {/* Basic Info */}
          <div className="rounded-2xl border border-gold/25 bg-white p-5 shadow-sm space-y-4">
            <h2 className="font-display text-xl font-semibold text-burgundy border-b border-gold/15 pb-2">
              Basic Details
            </h2>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label className="block text-xs font-semibold mb-1">Product Name *</label>
                <input
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Slug *</label>
                <input
                  required
                  value={slug}
                  onChange={(e) => {
                    setSlugEdited(true);
                    setSlug(slugify(e.target.value));
                  }}
                  className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm font-mono outline-none focus:border-burgundy"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">SKU</label>
                <input
                  value={sku ?? ''}
                  onChange={(e) => setSku(e.target.value)}
                  placeholder="e.g. VSH-ER-001"
                  className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm font-mono outline-none focus:border-burgundy"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Category *</label>
                <select
                  value={category}
                  onChange={(e) => {
                    const nextCat = e.target.value as Category;
                    setCategory(nextCat);
                    const opts = subCategoriesByCategory[nextCat];
                    setSubCategory(opts[0]?.slug ?? '');
                  }}
                  className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy"
                >
                  {Object.entries(categoryLabel).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Subcategory</label>
                <select
                  value={subCategory}
                  onChange={(e) => setSubCategory(e.target.value)}
                  disabled={subCategoriesByCategory[category].length === 0}
                  className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy disabled:opacity-50"
                >
                  {subCategoriesByCategory[category].length === 0 ? (
                    <option value="">None</option>
                  ) : (
                    <>
                      <option value="">Select subcategory</option>
                      {subCategoriesByCategory[category].map((s) => (
                        <option key={s.slug} value={s.slug}>
                          {s.label}
                        </option>
                      ))}
                    </>
                  )}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Gender</label>
                <select
                  value={gender}
                  onChange={(e) => setGender(e.target.value as Gender)}
                  className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy"
                >
                  {Object.entries(genderLabel).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Style</label>
                <select
                  value={style}
                  onChange={(e) => setStyle(e.target.value as Style)}
                  className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy"
                >
                  {Object.entries(styleLabel).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Finish / Tone</label>
                <select
                  value={tone}
                  onChange={(e) => setTone(e.target.value as Tone)}
                  className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy"
                >
                  {Object.entries(toneLabel).map(([k, v]) => (
                    <option key={k} value={k}>
                      {v}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Material</label>
                <input
                  value={material}
                  onChange={(e) => setMaterial(e.target.value)}
                  className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Colour</label>
                <input
                  value={colour}
                  onChange={(e) => setColour(e.target.value)}
                  className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={isGoldPlated}
                onChange={(e) => setIsGoldPlated(e.target.checked)}
                className="h-4 w-4 accent-[#5A2536]"
              />
              <span className="text-xs font-semibold text-charcoal">
                Gold Plated (appears in /collections/gold-plated)
              </span>
            </label>

            <div>
              <label className="block text-xs font-semibold mb-1">Description</label>
              <textarea
                rows={3}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy"
              />
            </div>
          </div>

          {/* Pricing, Stock & Logistics */}
          <div className="rounded-2xl border border-gold/25 bg-white p-5 shadow-sm space-y-4">
            <div className="flex items-center justify-between border-b border-gold/15 pb-2">
              <h2 className="font-display text-xl font-semibold text-burgundy">Pricing &amp; Inventory</h2>
              <span className="rounded-full bg-gold/15 px-2.5 py-0.5 text-xs font-bold text-gold-dark">
                {liveDiscount}% OFF
              </span>
            </div>
            <div className="grid gap-4 sm:grid-cols-4">
              <div>
                <label className="block text-xs font-semibold mb-1">Price (₹) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={price}
                  onChange={(e) => setPrice(e.target.value)}
                  className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">MRP (₹) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={mrp}
                  onChange={(e) => setMrp(e.target.value)}
                  className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Stock *</label>
                <input
                  type="number"
                  min={0}
                  required
                  value={stock}
                  onChange={(e) => setStock(e.target.value)}
                  className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Weight (g) *</label>
                <input
                  type="number"
                  min={1}
                  required
                  value={weightGrams}
                  onChange={(e) => setWeightGrams(e.target.value)}
                  className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy"
                />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-semibold mb-1">Rating (0–5)</label>
                <input
                  type="number"
                  step="0.1"
                  min={0}
                  max={5}
                  value={rating}
                  onChange={(e) => setRating(e.target.value)}
                  className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy"
                />
              </div>
              <div>
                <label className="block text-xs font-semibold mb-1">Reviews Count</label>
                <input
                  type="number"
                  min={0}
                  value={reviews}
                  onChange={(e) => setReviews(e.target.value)}
                  className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 px-3 py-2 text-sm outline-none focus:border-burgundy"
                />
              </div>
            </div>
          </div>

          {/* Collections & Flags */}
          <div className="rounded-2xl border border-gold/25 bg-white p-5 shadow-sm space-y-4">
            <h2 className="font-display text-xl font-semibold text-burgundy border-b border-gold/15 pb-2">
              Collections &amp; Visibility
            </h2>
            <div>
              <p className="text-xs font-semibold mb-2">Collections</p>
              <div className="flex flex-wrap gap-4">
                {(Object.entries(collectionTagLabel) as [CollectionTag, string][]).map(([k, label]) => (
                  <label key={k} className="inline-flex items-center gap-2 text-xs cursor-pointer">
                    <input
                      type="checkbox"
                      checked={collections.includes(k)}
                      onChange={() => toggleCollection(k)}
                      className="h-4 w-4 accent-[#5A2536]"
                    />
                    <span>{label}</span>
                  </label>
                ))}
              </div>
            </div>

            <div className="flex flex-wrap gap-6 pt-2">
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isNew}
                  onChange={(e) => setIsNew(e.target.checked)}
                  className="h-4 w-4 accent-[#5A2536]"
                />
                <span>New Arrival</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={bestseller}
                  onChange={(e) => setBestseller(e.target.checked)}
                  className="h-4 w-4 accent-[#5A2536]"
                />
                <span>Best Seller</span>
              </label>
              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={isActive}
                  onChange={(e) => setIsActive(e.target.checked)}
                  className="h-4 w-4 accent-[#5A2536]"
                />
                <span>Active (Visible on storefront)</span>
              </label>
            </div>
          </div>

          {/* Images */}
          <div className="rounded-2xl border border-gold/25 bg-white p-5 shadow-sm space-y-4">
            <h2 className="font-display text-xl font-semibold text-burgundy border-b border-gold/15 pb-2">
              Product Images
            </h2>

            <div className="flex flex-wrap items-center gap-3">
              <label className="inline-flex cursor-pointer items-center gap-2 rounded-xl border border-burgundy bg-[#FAF6F0] px-4 py-2.5 text-xs font-semibold text-burgundy hover:bg-burgundy hover:text-white transition">
                <Upload size={15} />
                <span>{uploading ? 'Uploading...' : 'Upload Photos'}</span>
                <input
                  type="file"
                  accept="image/*"
                  multiple
                  disabled={uploading}
                  onChange={(e) => void handleFiles(e.target.files)}
                  className="hidden"
                />
              </label>

              <div className="flex flex-1 min-w-[220px] gap-2">
                <div className="relative flex-1">
                  <LinkIcon size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-charcoal/40" />
                  <input
                    value={urlInput}
                    onChange={(e) => setUrlInput(e.target.value)}
                    placeholder="Or paste image URL..."
                    className="w-full rounded-xl border border-gold/30 bg-[#FAF6F0]/60 pl-8 pr-3 py-2 text-xs outline-none focus:border-burgundy"
                  />
                </div>
                <button
                  type="button"
                  onClick={addImageUrl}
                  className="rounded-xl border border-gold/40 px-3 py-2 text-xs font-semibold hover:bg-[#FAF6F0]"
                >
                  Add URL
                </button>
              </div>
            </div>

            {images.length > 0 ? (
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-2">
                {images.map((url, idx) => (
                  <div
                    key={`${url}-${idx}`}
                    draggable
                    onDragStart={() => setDragIdx(idx)}
                    onDragOver={(e) => e.preventDefault()}
                    onDrop={() => {
                      if (dragIdx !== null) moveImage(dragIdx, idx);
                      setDragIdx(null);
                    }}
                    className="group relative aspect-[4/5] overflow-hidden rounded-xl border border-gold/30 bg-ivory-deep"
                  >
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={url} alt={`Product ${idx + 1}`} className="h-full w-full object-cover" />
                    <div className="absolute inset-x-0 top-0 flex items-center justify-between bg-black/55 px-2 py-1 text-[10px] text-white">
                      <span className="inline-flex items-center gap-1 cursor-grab">
                        <GripVertical size={12} /> {idx === 0 ? 'Cover' : `#${idx + 1}`}
                      </span>
                      <button
                        type="button"
                        onClick={() => setImages((prev) => prev.filter((_, i) => i !== idx))}
                        className="p-0.5 hover:text-red-300"
                        aria-label="Remove image"
                      >
                        <Trash2 size={13} />
                      </button>
                    </div>
                    {images.length > 1 && (
                      <div className="absolute inset-x-0 bottom-0 flex items-center justify-between bg-black/55 px-1.5 py-1 text-white">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => moveImage(idx, idx - 1)}
                          aria-label="Move image left"
                          className="rounded p-1 hover:bg-white/20 disabled:opacity-30"
                        >
                          <ChevronLeft size={14} />
                        </button>
                        <button
                          type="button"
                          disabled={idx === images.length - 1}
                          onClick={() => moveImage(idx, idx + 1)}
                          aria-label="Move image right"
                          className="rounded p-1 hover:bg-white/20 disabled:opacity-30"
                        >
                          <ChevronRight size={14} />
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-charcoal/55">
                No images uploaded yet — VAISHN&apos;s illustrated jewellery art will display as fallback.
              </p>
            )}
          </div>

          <div className="flex gap-3">
            <button
              type="submit"
              disabled={saving || uploading}
              className="btn-burgundy !px-8 !py-3 text-sm font-semibold disabled:opacity-50"
            >
              {saving ? 'Saving...' : isEdit ? 'Save Changes' : 'Create Product'}
            </button>
            <Link href="/admin/products" className="btn-outline !py-3 !px-6 text-sm">
              Cancel
            </Link>
          </div>
        </div>

        {/* Right: Live Preview */}
        <div className="lg:col-span-4">
          <div className="sticky top-6 rounded-2xl border border-gold/25 bg-white p-5 shadow-sm">
            <p className="text-xs font-semibold uppercase tracking-wider text-gold-dark mb-3">
              Live Storefront Preview
            </p>
            <div className="max-w-[260px] mx-auto border border-gold/20">
              <CatalogProvider products={[previewProduct]}>
                <StoreProvider>
                  <ProductCard product={previewProduct} />
                </StoreProvider>
              </CatalogProvider>
            </div>
          </div>
        </div>
      </form>
    </div>
  );
}
