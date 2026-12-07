import { OffError } from '@/api/openFoodFacts';
import type { Product } from '@/api/product';
import { migrate } from '@/db/migrations';
import { createProductCache } from '@/db/productCache';
import { openInMemoryDatabase } from '@/db/testing/nodeSqlite';

import { loadProduct } from './productLoader';

const product = { barcode: '5449000000996', names: { default: 'Cola' } } as Product;

async function cacheWith(saved?: Product) {
  const db = openInMemoryDatabase();
  await migrate(db);
  const cache = createProductCache(db);
  if (saved) await cache.put(saved, 100);
  return cache;
}

describe('loadProduct', () => {
  it('returns the network answer and saves it for offline use', async () => {
    const cache = await cacheWith();
    const result = await loadProduct(product.barcode, {
      cache,
      fetchProductImpl: async () => product,
      now: () => 42,
    });
    expect(result).toEqual({ product, source: 'network' });
    expect(await cache.get(product.barcode)).toEqual({ product, fetchedAt: 42 });
  });

  it.each(['network', 'timeout', 'server'] as const)(
    'falls back to the saved copy on a %s error',
    async (kind) => {
      const cache = await cacheWith(product);
      const result = await loadProduct(product.barcode, {
        cache,
        fetchProductImpl: async () => {
          throw new OffError(kind, kind);
        },
      });
      expect(result).toEqual({ product, source: 'cache', fetchedAt: 100 });
    },
  );

  it('rethrows a transient error when nothing is saved', async () => {
    const cache = await cacheWith();
    await expect(
      loadProduct(product.barcode, {
        cache,
        fetchProductImpl: async () => {
          throw new OffError('network', 'offline');
        },
      }),
    ).rejects.toMatchObject({ kind: 'network' });
  });

  it('does not hide "not found" behind a saved copy', async () => {
    const cache = await cacheWith(product);
    await expect(
      loadProduct(product.barcode, {
        cache,
        fetchProductImpl: async () => {
          throw new OffError('notFound', 'gone');
        },
      }),
    ).rejects.toMatchObject({ kind: 'notFound' });
  });
});
