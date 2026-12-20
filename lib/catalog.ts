import { revalidatePath, revalidateTag, unstable_cache } from 'next/cache';
import type { Category, CollectionTag, Gender, Product, Style, Tone } from './data';
import { getSupabaseAdmin } from './supabase';

export interface DbProductRow {
  id: string;
  slug: string;
  sku: string | null;
  name: string;
  description: string;
  category: string;
  sub_category?: string | null;
  is_gold_plated: boolean;
  gender: Gender;
  style: Style;
  material: string;
  colour: string;
  tone: Tone;
  price: number;
  mrp: number;
  stock: number;
  weight_grams: number;
  rating: number | string;
  reviews: number;
  collections: CollectionTag[] | null;
  is_new: boolean;
  is_bestseller: boolean;
  is_active: boolean;
  images: string[] | null;
  created_at?: string;
  updated_at?: string;
}

function normalizeCategory(
  rawCat: string,
  rawSub?: string | null
): { category: Category; subCategory: string | null } {
  if (
    rawCat === 'jewellery' ||
    rawCat === 'clothing' ||
    rawCat === 'footwear' ||
    rawCat === 'daily-essentials' ||
    rawCat === 'accessories'
  ) {
    return { category: rawCat, subCategory: rawSub || null };
  }
  if (rawCat === 'earrings' || rawCat === 'bracelets' || rawCat === 'rings') {
    return { category: 'jewellery', subCategory: rawSub || rawCat };
  }
  if (rawCat === 'chains') {
    return { category: 'jewellery', subCategory: rawSub || 'necklaces' };
  }
  if (rawCat === 'watches') {
    return { category: 'accessories', subCategory: rawSub || 'watches' };
  }
  return { category: 'daily-essentials', subCategory: rawSub || null };
}

export function mapDbProduct(row: DbProductRow): Product {
  const { category, subCategory } = normalizeCategory(row.category, row.sub_category);
  return {
    id: row.id,
    slug: row.slug,
    sku: row.sku,
    name: row.name,
    description: row.description ?? '',
    category,
    subCategory,
    isGoldPlated: Boolean(row.is_gold_plated),
    gender: row.gender,
    style: row.style,
    material: row.material ?? '',
    colour: row.colour ?? '',
    tone: row.tone,
    price: Number(row.price),
    mrp: Number(row.mrp),
    stock: Number(row.stock),
    weightGrams: Number(row.weight_grams || 100),
    rating: Number(row.rating ?? 4.5),
    reviews: Number(row.reviews ?? 0),
    collections: Array.isArray(row.collections) ? row.collections : [],
    isNew: Boolean(row.is_new),
    bestseller: Boolean(row.is_bestseller),
    isActive: Boolean(row.is_active),
    images: Array.isArray(row.images) ? row.images : [],
  };
}

const fetchActiveCatalog = unstable_cache(
  async (): Promise<Product[]> => {
    const supabase = getSupabaseAdmin();
    const { data, error } = await supabase
      .from('products')
      .select('*')
      .eq('is_active', true)
      .order('created_at', { ascending: false });

    if (error) {
      throw new Error(`Failed to load catalog: ${error.message}`);
    }
    return ((data ?? []) as DbProductRow[]).map(mapDbProduct);
  },
  ['catalog'],
  { tags: ['catalog'], revalidate: 300 }
);

export async function getCatalog(): Promise<Product[]> {
  return fetchActiveCatalog();
}

export async function getProductBySlug(slug: string): Promise<Product | null> {
  const catalog = await getCatalog();
  return catalog.find((p) => p.slug === slug) ?? null;
}

export async function getAllProductsAdmin(): Promise<Product[]> {
  const supabase = getSupabaseAdmin();
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) {
    throw new Error(`Failed to load admin catalog: ${error.message}`);
  }
  return ((data ?? []) as DbProductRow[]).map(mapDbProduct);
}

export function revalidateCatalog(): void {
  revalidateTag('catalog');
  revalidatePath('/', 'layout');
}
