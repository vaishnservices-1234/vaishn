import { notFound } from 'next/navigation';
import type { Metadata } from 'next';
import ProductView from '@/components/ProductView';
import { getCatalog, getProductBySlug } from '@/lib/catalog';
import { categoryLabel } from '@/lib/data';

export const dynamic = 'force-dynamic';

export async function generateMetadata({ params }: { params: { slug: string } }): Promise<Metadata> {
  const p = await getProductBySlug(params.slug);
  if (!p) return { title: 'VAISHN' };
  const title = `${p.name} — VAISHN`;
  const description = p.description || `${p.name} (${categoryLabel[p.category]}) by VAISHN.`;
  return {
    title,
    description,
    openGraph: {
      title,
      description,
      images: p.images.length > 0 ? [{ url: p.images[0], alt: p.name }] : undefined,
    },
  };
}

export default async function ProductPage({ params }: { params: { slug: string } }) {
  const p = await getProductBySlug(params.slug);
  if (!p) notFound();

  const all = await getCatalog();
  const related = all
    .filter((x) => x.id !== p.id && (x.category === p.category || x.style === p.style))
    .slice(0, 8);

  const baseUrl = process.env.NEXT_PUBLIC_APP_URL?.trim() || 'https://vaishn.in';
  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Product',
    name: p.name,
    description: p.description,
    sku: p.sku || p.slug,
    image: p.images.length > 0 ? p.images : undefined,
    brand: { '@type': 'Brand', name: 'VAISHN' },
    offers: {
      '@type': 'Offer',
      priceCurrency: 'INR',
      price: p.price,
      availability: p.stock > 0 ? 'https://schema.org/InStock' : 'https://schema.org/OutOfStock',
      url: `${baseUrl}/products/${p.slug}`,
    },
    aggregateRating:
      p.reviews > 0
        ? {
            '@type': 'AggregateRating',
            ratingValue: p.rating,
            reviewCount: p.reviews,
          }
        : undefined,
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <ProductView key={p.id} product={p} related={related} />
    </>
  );
}
