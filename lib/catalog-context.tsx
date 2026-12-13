'use client';
import { createContext, useContext, useMemo, ReactNode } from 'react';
import type { Product } from './data';

interface CatalogCtxValue {
  products: Product[];
  byId: (id: string) => Product | undefined;
  bySlug: (slug: string) => Product | undefined;
}

const CatalogCtx = createContext<CatalogCtxValue | null>(null);

export function CatalogProvider({
  products,
  children,
}: {
  products: Product[];
  children: ReactNode;
}) {
  const value = useMemo<CatalogCtxValue>(() => {
    const idMap = new Map<string, Product>();
    const slugMap = new Map<string, Product>();
    for (const p of products) {
      idMap.set(p.id, p);
      slugMap.set(p.slug, p);
    }
    return {
      products,
      byId: (id: string) => idMap.get(id),
      bySlug: (slug: string) => slugMap.get(slug),
    };
  }, [products]);

  return <CatalogCtx.Provider value={value}>{children}</CatalogCtx.Provider>;
}

export function useCatalog(): CatalogCtxValue {
  const ctx = useContext(CatalogCtx);
  if (!ctx) throw new Error('CatalogProvider missing');
  return ctx;
}
