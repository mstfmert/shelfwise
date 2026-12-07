import beverage from './__fixtures__/product-beverage.json';
import found from './__fixtures__/product-found.json';
import notFound from './__fixtures__/product-not-found.json';
import { fetchProduct, OffError, parseProductResponse, USER_AGENT } from './openFoodFacts';
import { productName, tagLabel } from './product';

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

function fetchReturning(response: Response | (() => Promise<Response>)) {
  return jest.fn<Promise<Response>, Parameters<typeof fetch>>(
    typeof response === 'function' ? response : () => Promise.resolve(response),
  );
}

async function errorKind(promise: Promise<unknown>): Promise<string> {
  try {
    await promise;
  } catch (error) {
    if (error instanceof OffError) return error.kind;
    throw error;
  }
  throw new Error('Expected the promise to reject');
}

describe('parseProductResponse', () => {
  it('maps a recorded Open Food Facts response', () => {
    const product = parseProductResponse('3017624010701', found);
    expect(product).toMatchObject({
      barcode: '3017624010701',
      brand: 'Ferrero',
      quantity: '400.0 g',
      nutriScore: 'e',
      novaGroup: null, // missing in this record
      allergens: ['en:nuts'],
      additives: [],
      isBeverage: false,
    });
    expect(product.names.default).toBeTruthy();
    expect(product.imageUrl).toMatch(/^https:\/\/images\.openfoodfacts\.org\//);
    expect(product.nutrients.energyKcal).toBe(539);
    expect(product.nutrients.saturatedFat).toBe(10.6);
  });

  it('detects drinks and reads NOVA groups', () => {
    const product = parseProductResponse('5449000000996', beverage);
    expect(product.isBeverage).toBe(true);
    expect(product.novaGroup).toBe(4);
    expect(product.additives).toEqual(['en:e150d']);
    expect(productName(product, 'de')).toBe('Coca-Cola');
    expect(productName(product, 'fr')).toBe('Coca-Cola Original');
  });

  it('reports a missing product as notFound', () => {
    expect(() => parseProductResponse('8690000000009', notFound)).toThrow(
      expect.objectContaining({ kind: 'notFound' }),
    );
  });

  it('keeps the product when single fields are malformed', () => {
    const product = parseProductResponse('5449000000996', {
      status: 1,
      product: {
        product_name: '  Oat drink ',
        nutriscore_grade: 'unknown',
        nova_group: '3',
        image_front_url: 'not a url',
        allergens_tags: 'en:gluten',
        nutriments: { sugars_100g: '4,5', salt_100g: 'n/a' },
      },
    });
    expect(product).toMatchObject({
      names: { default: 'Oat drink' },
      nutriScore: null,
      novaGroup: 3,
      imageUrl: null,
      allergens: [],
    });
    expect(product.nutrients.sugars).toBe(4.5);
    expect(product.nutrients.salt).toBeNull();
  });

  it('rejects a body that is not a product response', () => {
    expect(() => parseProductResponse('5449000000996', { hello: 'world' })).toThrow(
      expect.objectContaining({ kind: 'badResponse' }),
    );
  });
});

describe('fetchProduct', () => {
  it('sends a descriptive User-Agent and asks only for the fields it uses', async () => {
    const fetchImpl = fetchReturning(jsonResponse(found));
    await fetchProduct('3017624010701', { fetchImpl });

    const [url, init] = fetchImpl.mock.calls[0] ?? [];
    expect(String(url)).toMatch(/\/api\/v2\/product\/3017624010701\.json\?fields=code,product_name/);
    expect(init?.headers).toMatchObject({ 'User-Agent': USER_AGENT });
    expect(USER_AGENT).not.toMatch(/@/); // no personal e-mail address
  });

  it('treats the 404 "product not found" body as notFound', async () => {
    const fetchImpl = fetchReturning(jsonResponse(notFound, 404));
    await expect(errorKind(fetchProduct('8690000000009', { fetchImpl }))).resolves.toBe('notFound');
  });

  it.each([
    [503, 'server'],
    [429, 'rateLimited'],
    [403, 'badResponse'],
  ])('maps HTTP %i to %s', async (status, kind) => {
    const fetchImpl = fetchReturning(jsonResponse({}, status));
    await expect(errorKind(fetchProduct('5449000000996', { fetchImpl }))).resolves.toBe(kind);
  });

  it('maps a failed connection to network', async () => {
    const fetchImpl = fetchReturning(() => Promise.reject(new TypeError('Network request failed')));
    await expect(errorKind(fetchProduct('5449000000996', { fetchImpl }))).resolves.toBe('network');
  });

  it('gives up after the timeout', async () => {
    const fetchImpl = fetchReturning(
      () =>
        new Promise<Response>((_, reject) => {
          const signal = fetchImpl.mock.calls[0]?.[1]?.signal;
          signal?.addEventListener('abort', () => reject(new Error('Aborted')));
        }),
    );
    await expect(errorKind(fetchProduct('5449000000996', { fetchImpl, timeoutMs: 10 }))).resolves.toBe(
      'timeout',
    );
  });

  it('rejects malformed barcodes without calling the network', async () => {
    const fetchImpl = fetchReturning(jsonResponse(found));
    await expect(errorKind(fetchProduct('12ab', { fetchImpl }))).resolves.toBe('invalidBarcode');
    expect(fetchImpl).not.toHaveBeenCalled();
  });

  it('marks only connection and server problems as transient', () => {
    expect(new OffError('timeout', '').isTransient).toBe(true);
    expect(new OffError('server', '').isTransient).toBe(true);
    expect(new OffError('notFound', '').isTransient).toBe(false);
  });
});

describe('tagLabel', () => {
  it.each([
    ['en:milk', 'milk'],
    ['en:e150d', 'E150d'],
    ['en:soybeans', 'soybeans'],
    ['en:sulphur-dioxide-and-sulphites', 'sulphur dioxide and sulphites'],
  ])('%s → %s', (tag, label) => {
    expect(tagLabel(tag)).toBe(label);
  });
});
