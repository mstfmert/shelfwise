export type NutriScoreGrade = 'a' | 'b' | 'c' | 'd' | 'e';
export type NovaGroup = 1 | 2 | 3 | 4;

/** Per 100 g (or 100 ml for drinks). `null` when the database has no value. */
export interface Nutrients {
  energyKcal: number | null;
  fat: number | null;
  saturatedFat: number | null;
  carbohydrates: number | null;
  sugars: number | null;
  fiber: number | null;
  proteins: number | null;
  salt: number | null;
}

/** A product as the app uses it, independent of the Open Food Facts wire format. */
export interface Product {
  barcode: string;
  /** Product names by language code; `default` is the name in the product's main language. */
  names: Partial<Record<'default' | 'en' | 'de' | 'tr', string>>;
  brand: string | null;
  quantity: string | null;
  imageUrl: string | null;
  nutriScore: NutriScoreGrade | null;
  novaGroup: NovaGroup | null;
  /** Allergen tags such as `en:milk`. */
  allergens: string[];
  /** Additive tags such as `en:e150d`. */
  additives: string[];
  nutrients: Nutrients;
  isBeverage: boolean;
}

/** Best name for the user's language, falling back to the main and English names. */
export function productName(product: Pick<Product, 'names'>, language: string): string | null {
  const { names } = product;
  const preferred = names[language as keyof Product['names']];
  return preferred ?? names.default ?? names.en ?? null;
}

/** `en:milk` → `milk`, `en:e150d` → `E150d`, `de:sellerie` → `sellerie`. */
export function tagLabel(tag: string): string {
  const value = tag.includes(':') ? tag.slice(tag.indexOf(':') + 1) : tag;
  const readable = value.replace(/-/g, ' ');
  return /^e\d/.test(readable) ? `E${readable.slice(1)}` : readable;
}
