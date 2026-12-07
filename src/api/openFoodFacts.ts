import { z } from 'zod';

import type { NovaGroup, NutriScoreGrade, Product } from './product';

export const OFF_BASE_URL = 'https://world.openfoodfacts.org';
/**
 * Open Food Facts asks every client to identify itself with an app name and a
 * way to reach the maintainers. See https://openfoodfacts.github.io/openfoodfacts-server/api/
 */
export const USER_AGENT = 'Shelfwise/0.1 (+https://github.com/mstfmert/shelfwise)';
export const REQUEST_TIMEOUT_MS = 10_000;

const FIELDS = [
  'code',
  'product_name',
  'product_name_en',
  'product_name_de',
  'product_name_tr',
  'brands',
  'quantity',
  'image_front_url',
  'nutriscore_grade',
  'nova_group',
  'allergens_tags',
  'additives_tags',
  'categories_tags',
  'nutriments',
].join(',');

export type OffErrorKind =
  'invalidBarcode' | 'notFound' | 'network' | 'timeout' | 'rateLimited' | 'server' | 'badResponse';

export class OffError extends Error {
  constructor(
    readonly kind: OffErrorKind,
    message: string,
  ) {
    super(message);
    this.name = 'OffError';
  }

  /** Worth trying again: the problem is on the way or on the server, not the product. */
  get isTransient(): boolean {
    return (
      this.kind === 'network' ||
      this.kind === 'timeout' ||
      this.kind === 'server' ||
      this.kind === 'rateLimited'
    );
  }
}

// --- Wire format --------------------------------------------------------------
// Fields are validated one by one and fall back to `null` when malformed, so a
// single odd value in this crowd-sourced database never hides the whole product.

const optionalText = z
  .string()
  .transform((value) => value.trim() || null)
  .nullish()
  .catch(null);
const tags = z.array(z.string()).catch([]).default([]);
const numberLike = z.union([z.number(), z.string()]).transform((value) => {
  const parsed = typeof value === 'number' ? value : Number(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
});
const optionalNumber = numberLike.nullish().catch(null);

const wireProduct = z.object({
  code: z.string().optional(),
  product_name: optionalText,
  product_name_en: optionalText,
  product_name_de: optionalText,
  product_name_tr: optionalText,
  brands: optionalText,
  quantity: optionalText,
  image_front_url: z.url().nullish().catch(null),
  nutriscore_grade: z.enum(['a', 'b', 'c', 'd', 'e']).nullish().catch(null),
  nova_group: optionalNumber,
  allergens_tags: tags,
  additives_tags: tags,
  categories_tags: tags,
  nutriments: z.record(z.string(), z.unknown()).catch({}).default({}),
});

const wireResponse = z.object({
  status: z.union([z.literal(0), z.literal(1)]),
  product: wireProduct.optional(),
});

type WireProduct = z.infer<typeof wireProduct>;

function per100(nutriments: Record<string, unknown>, key: string): number | null {
  const parsed = optionalNumber.safeParse(nutriments[`${key}_100g`]);
  return parsed.success ? (parsed.data ?? null) : null;
}

function toNovaGroup(value: number | null | undefined): NovaGroup | null {
  return value === 1 || value === 2 || value === 3 || value === 4 ? value : null;
}

export function toProduct(barcode: string, wire: WireProduct): Product {
  const names: Product['names'] = {};
  if (wire.product_name) names.default = wire.product_name;
  if (wire.product_name_en) names.en = wire.product_name_en;
  if (wire.product_name_de) names.de = wire.product_name_de;
  if (wire.product_name_tr) names.tr = wire.product_name_tr;

  const n = wire.nutriments;
  return {
    barcode,
    names,
    brand: wire.brands?.split(',')[0]?.trim() || null,
    quantity: wire.quantity ?? null,
    imageUrl: wire.image_front_url ?? null,
    nutriScore: (wire.nutriscore_grade ?? null) as NutriScoreGrade | null,
    novaGroup: toNovaGroup(wire.nova_group),
    allergens: wire.allergens_tags,
    additives: wire.additives_tags,
    isBeverage: wire.categories_tags.includes('en:beverages'),
    nutrients: {
      energyKcal: per100(n, 'energy-kcal'),
      fat: per100(n, 'fat'),
      saturatedFat: per100(n, 'saturated-fat'),
      carbohydrates: per100(n, 'carbohydrates'),
      sugars: per100(n, 'sugars'),
      fiber: per100(n, 'fiber'),
      proteins: per100(n, 'proteins'),
      salt: per100(n, 'salt'),
    },
  };
}

/** Turns a parsed JSON body into a product, or throws an {@link OffError}. */
export function parseProductResponse(barcode: string, body: unknown): Product {
  const parsed = wireResponse.safeParse(body);
  if (!parsed.success) throw new OffError('badResponse', 'Unexpected response from Open Food Facts');
  if (parsed.data.status === 0 || !parsed.data.product) {
    throw new OffError('notFound', `No product with barcode ${barcode}`);
  }
  return toProduct(barcode, parsed.data.product);
}

export interface FetchProductOptions {
  fetchImpl?: typeof fetch;
  timeoutMs?: number;
  signal?: AbortSignal;
}

export async function fetchProduct(barcode: string, options: FetchProductOptions = {}): Promise<Product> {
  const { fetchImpl = fetch, timeoutMs = REQUEST_TIMEOUT_MS, signal } = options;
  if (!/^\d{8,14}$/.test(barcode)) throw new OffError('invalidBarcode', `Invalid barcode: ${barcode}`);

  const controller = new AbortController();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);
  const forwardAbort = () => controller.abort();
  signal?.addEventListener('abort', forwardAbort);

  let response: Response;
  try {
    response = await fetchImpl(`${OFF_BASE_URL}/api/v2/product/${barcode}.json?fields=${FIELDS}`, {
      headers: { 'User-Agent': USER_AGENT, Accept: 'application/json' },
      signal: controller.signal,
    });
  } catch (error) {
    if (timedOut) throw new OffError('timeout', 'Open Food Facts did not answer in time');
    if (signal?.aborted) throw error;
    throw new OffError('network', error instanceof Error ? error.message : 'Network request failed');
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', forwardAbort);
  }

  if (response.status === 429) throw new OffError('rateLimited', 'Too many requests');
  if (response.status >= 500) throw new OffError('server', `Open Food Facts returned ${response.status}`);
  if (!response.ok && response.status !== 404) {
    throw new OffError('badResponse', `Open Food Facts returned ${response.status}`);
  }

  let body: unknown;
  try {
    body = await response.json();
  } catch {
    throw new OffError('badResponse', 'Open Food Facts returned invalid JSON');
  }
  return parseProductResponse(barcode, body);
}
