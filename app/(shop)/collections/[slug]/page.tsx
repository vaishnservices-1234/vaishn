import { notFound } from 'next/navigation';
import CollectionView from '@/components/CollectionView';
import { getCatalog } from '@/lib/catalog';
import { collections } from '@/lib/data';

export const dynamic = 'force-dynamic';

export function generateMetadata({ params }: { params: { slug: string } }) {
  const c = collections[params.slug];
  return {
    title: c ? `${c.title} — VAISHN` : 'VAISHN',
    description: c?.desc,
  };
}

export default async function CollectionPage({ params }: { params: { slug: string } }) {
  const c = collections[params.slug];
  if (!c) notFound();
  const products = await getCatalog();
  return <CollectionView title={c.title} desc={c.desc} products={products.filter(c.filter)} />;
}
