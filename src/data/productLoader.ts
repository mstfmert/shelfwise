import { fetchProduct, OffError, type FetchProductOptions } from '@/api/openFoodFacts';
import type { Product } from '@/api/product';
import type { ProductCache } from '@/db/productCache';

export type ProductResult =
  { product: Product; source: 'network' } | { product: Product; source: 'cache'; fetchedAt: number };

interface LoadProductDeps {
  cache: ProductCache;
  fetchProductImpl?: (barcode: string, options?: FetchProductOptions) => Promise<Product>;
  now?: () => number;
  signal?: AbortSignal;
}

/**
 * Network first, then the local copy. A fresh answer is saved for offline use.
 * When the network fails for a reason worth retrying (offline, timeout, server
 * error) a previously saved copy is returned instead. "Not found" is never
 * hidden behind a cached copy, because the database is the source of truth.
 */
export async function loadProduct(barcode: string, deps: LoadProductDeps): Promise<ProductResult> {
  const { cache, fetchProductImpl = fetchProduct, now = Date.now, signal } = deps;
  try {
    const product = await fetchProductImpl(barcode, { signal });
    await cache.put(product, now()).catch(() => undefined);
    return { product, source: 'network' };
  } catch (error) {
    if (error instanceof OffError && error.isTransient) {
      const cached = await cache.get(barcode);
      if (cached) return { product: cached.product, source: 'cache', fetchedAt: cached.fetchedAt };
    }
    throw error;
  }
}
