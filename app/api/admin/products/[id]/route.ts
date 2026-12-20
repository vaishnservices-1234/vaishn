import { NextResponse } from 'next/server';
import { z } from 'zod';
import { assertAdmin } from '@/lib/admin-auth';
import { DbProductRow, mapDbProduct, revalidateCatalog } from '@/lib/catalog';
import { ProductFormSchema } from '@/lib/product-schema';
import { getStorageBucket, getSupabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

const QuickPatchSchema = z.object({
  stock: z.coerce.number().int().min(0).optional(),
  isActive: z.boolean().optional(),
});

export async function GET(_req: Request, { params }: { params: { id: string } }) {
  const auth = await assertAdmin();
  if ('error' in auth) return auth.error;

  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', params.id)
    .maybeSingle();

  if (error || !data) {
    return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
  }
  return NextResponse.json({ product: mapDbProduct(data as DbProductRow) });
}

export async function PATCH(req: Request, { params }: { params: { id: string } }) {
  const auth = await assertAdmin();
  if ('error' in auth) return auth.error;

  try {
    const body = await req.json();
    const supabase = getSupabaseAdmin();

    // Quick inline update (stock / isActive only)
    if (body?.quick === true) {
      const q = QuickPatchSchema.safeParse(body);
      if (!q.success) {
        return NextResponse.json({ error: 'Invalid quick update fields.' }, { status: 400 });
      }
      const updates: Record<string, unknown> = { updated_at: new Date().toISOString() };
      if (q.data.stock !== undefined) updates.stock = q.data.stock;
      if (q.data.isActive !== undefined) updates.is_active = q.data.isActive;

      const { data, error } = await supabase
        .from('products')
        .update(updates)
        .eq('id', params.id)
        .select('*')
        .maybeSingle();

      if (error || !data) {
        return NextResponse.json({ error: error?.message || 'Product not found.' }, { status: 404 });
      }
      revalidateCatalog();
      return NextResponse.json({ product: mapDbProduct(data as DbProductRow) });
    }

    const parsed = ProductFormSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid product data.' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const { data, error } = await supabase
      .from('products')
      .update({
        name: d.name,
        slug: d.slug,
        sku: d.sku || null,
        category: d.category,
        sub_category: d.subCategory || null,
        is_gold_plated: d.isGoldPlated,
        gender: d.gender,
        style: d.style,
        material: d.material,
        colour: d.colour,
        tone: d.tone,
        price: d.price,
        mrp: d.mrp,
        stock: d.stock,
        weight_grams: d.weightGrams,
        description: d.description,
        collections: d.collections,
        is_new: d.isNew,
        is_bestseller: d.bestseller,
        is_active: d.isActive,
        rating: d.rating,
        reviews: d.reviews,
        images: d.images,
        updated_at: new Date().toISOString(),
      })
      .eq('id', params.id)
      .select('*')
      .maybeSingle();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ error: 'Slug or SKU already in use by another product.' }, { status: 409 });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!data) {
      return NextResponse.json({ error: 'Product not found.' }, { status: 404 });
    }

    revalidateCatalog();
    return NextResponse.json({ product: mapDbProduct(data as DbProductRow) });
  } catch {
    return NextResponse.json({ error: 'Unable to update product.' }, { status: 500 });
  }
}

export async function DELETE(_req: Request, { params }: { params: { id: string } }) {
  const auth = await assertAdmin();
  if ('error' in auth) return auth.error;

  try {
    const supabase = getSupabaseAdmin();
    const { data: existing } = await supabase
      .from('products')
      .select('images')
      .eq('id', params.id)
      .maybeSingle();

    const { error } = await supabase.from('products').delete().eq('id', params.id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    // Best-effort cleanup of product images in storage bucket
    const images = Array.isArray(existing?.images) ? (existing.images as string[]) : [];
    if (images.length > 0) {
      const bucket = getStorageBucket();
      const marker = `/object/public/${bucket}/`;
      const paths = images
        .map((url) => {
          const idx = url.indexOf(marker);
          return idx >= 0 ? decodeURIComponent(url.slice(idx + marker.length)) : null;
        })
        .filter((p): p is string => Boolean(p));

      if (paths.length > 0) {
        await supabase.storage.from(bucket).remove(paths).catch(() => {});
      }
    }

    revalidateCatalog();
    return NextResponse.json({ ok: true });
  } catch {
    return NextResponse.json({ error: 'Unable to delete product.' }, { status: 500 });
  }
}
