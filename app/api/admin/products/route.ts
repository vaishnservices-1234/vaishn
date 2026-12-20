import { NextResponse } from 'next/server';
import { assertAdmin } from '@/lib/admin-auth';
import { getAllProductsAdmin, mapDbProduct, DbProductRow, revalidateCatalog } from '@/lib/catalog';
import { ProductFormSchema } from '@/lib/product-schema';
import { getSupabaseAdmin } from '@/lib/supabase';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function GET() {
  const auth = await assertAdmin();
  if ('error' in auth) return auth.error;

  try {
    const products = await getAllProductsAdmin();
    return NextResponse.json({ products });
  } catch {
    return NextResponse.json({ error: 'Unable to load products.' }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const auth = await assertAdmin();
  if ('error' in auth) return auth.error;

  try {
    const parsed = ProductFormSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || 'Invalid product data.' },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const supabase = getSupabaseAdmin();

    const { data: created, error } = await supabase
      .from('products')
      .insert({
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
      })
      .select('*')
      .single();

    if (error) {
      if (error.code === '23505') {
        return NextResponse.json({ error: 'A product with this slug or SKU already exists.' }, { status: 409 });
      }
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    revalidateCatalog();
    return NextResponse.json({ product: mapDbProduct(created as DbProductRow) }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Unable to create product.' }, { status: 500 });
  }
}
