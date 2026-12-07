import type { Product } from '@/api/product';

import type { SqlDatabase } from './sql';

export interface CachedProduct {
  product: Product;
  fetchedAt: number;
}

/** Keeps the last answer for every scanned barcode so product pages also open offline. */
export function createProductCache(db: SqlDatabase) {
  return {
    async get(barcode: string): Promise<CachedProduct | null> {
      const row = await db.getFirstAsync<{ json: string; fetched_at: number }>(
        'SELECT json, fetched_at FROM product_cache WHERE barcode = ?',
        [barcode],
      );
      if (!row) return null;
      try {
        return { product: JSON.parse(row.json) as Product, fetchedAt: row.fetched_at };
      } catch {
        return null;
      }
    },

    async put(product: Product, fetchedAt: number): Promise<void> {
      await db.runAsync(
        `INSERT INTO product_cache (barcode, json, fetched_at) VALUES (?, ?, ?)
         ON CONFLICT (barcode) DO UPDATE SET json = excluded.json, fetched_at = excluded.fetched_at`,
        [product.barcode, JSON.stringify(product), fetchedAt],
      );
    },
  };
}

export type ProductCache = ReturnType<typeof createProductCache>;
