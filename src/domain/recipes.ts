import type { LocalDate } from './dates';
import { daysUntilExpiry, SOON_THRESHOLD_DAYS } from './expiry';
import type { PantryItem } from './pantry';
import { foldForSearch } from './search';

/** Languages recipes are written in; the same as the app's. */
export type RecipeLanguage = 'en' | 'de' | 'tr';

export type IngredientKey =
  | 'apple'
  | 'avocado'
  | 'banana'
  | 'berries'
  | 'bread'
  | 'butter'
  | 'carrot'
  | 'cheese'
  | 'chicken'
  | 'chickpeas'
  | 'cream'
  | 'cucumber'
  | 'egg'
  | 'garlic'
  | 'ham'
  | 'lemon'
  | 'lentils'
  | 'milk'
  | 'mince'
  | 'mushroom'
  | 'oats'
  | 'onion'
  | 'pasta'
  | 'pepper'
  | 'potato'
  | 'rice'
  | 'spinach'
  | 'tomato'
  | 'tortilla'
  | 'yogurt'
  | 'zucchini';

interface Ingredient {
  /** Folded words that name it on a pack, in English, German and Turkish. */
  words: readonly string[];
  name: Record<RecipeLanguage, string>;
}

/**
 * What each ingredient is called on packs. Words of four letters or more also match at the
 * start or end of a longer word, which catches German compounds ("Vollmilch", "Cherrytomaten",
 * "Hähnchenbrust"); shorter ones ("ei", "süt") only match whole words.
 */
export const INGREDIENTS: Record<IngredientKey, Ingredient> = {
  apple: { words: ['apple', 'apples', 'apfel', 'elma'], name: { en: 'apples', de: 'Äpfel', tr: 'elma' } },
  avocado: {
    words: ['avocado', 'avocados', 'avokado'],
    name: { en: 'avocado', de: 'Avocado', tr: 'avokado' },
  },
  banana: {
    words: ['banana', 'bananas', 'banane', 'bananen', 'muz'],
    name: { en: 'bananas', de: 'Bananen', tr: 'muz' },
  },
  berries: {
    words: [
      'berries',
      'strawberries',
      'blueberries',
      'raspberries',
      'beeren',
      'erdbeeren',
      'heidelbeeren',
      'himbeeren',
      'cilek',
      'ahududu',
    ],
    name: { en: 'berries', de: 'Beeren', tr: 'meyve (çilek vb.)' },
  },
  bread: {
    words: ['bread', 'toast', 'sourdough', 'baguette', 'brot', 'brotchen', 'ekmek', 'tost'],
    name: { en: 'bread', de: 'Brot', tr: 'ekmek' },
  },
  butter: { words: ['butter', 'tereyagi', 'tereyag'], name: { en: 'butter', de: 'Butter', tr: 'tereyağı' } },
  carrot: {
    words: ['carrot', 'carrots', 'karotte', 'karotten', 'mohre', 'mohren', 'havuc'],
    name: { en: 'carrots', de: 'Karotten', tr: 'havuç' },
  },
  cheese: {
    words: [
      'cheese',
      'cheddar',
      'gouda',
      'mozzarella',
      'feta',
      'parmesan',
      'emmentaler',
      'kase',
      'peynir',
      'kasar',
      'lor',
    ],
    name: { en: 'cheese', de: 'Käse', tr: 'peynir' },
  },
  chicken: {
    words: ['chicken', 'hahnchen', 'huhn', 'poulet', 'tavuk', 'pilic'],
    name: { en: 'chicken', de: 'Hähnchen', tr: 'tavuk' },
  },
  chickpeas: {
    words: ['chickpeas', 'chickpea', 'kichererbsen', 'nohut'],
    name: { en: 'chickpeas', de: 'Kichererbsen', tr: 'nohut' },
  },
  cream: {
    words: ['cream', 'sahne', 'schlagsahne', 'kochsahne', 'krema'],
    name: { en: 'cream', de: 'Sahne', tr: 'krema' },
  },
  cucumber: {
    words: ['cucumber', 'cucumbers', 'gurke', 'gurken', 'salatalik', 'hiyar'],
    name: { en: 'cucumber', de: 'Gurke', tr: 'salatalık' },
  },
  egg: { words: ['egg', 'eggs', 'ei', 'eier', 'yumurta'], name: { en: 'eggs', de: 'Eier', tr: 'yumurta' } },
  garlic: {
    words: ['garlic', 'knoblauch', 'sarimsak'],
    name: { en: 'garlic', de: 'Knoblauch', tr: 'sarımsak' },
  },
  ham: {
    words: ['ham', 'salami', 'sausage', 'schinken', 'wurst', 'sucuk', 'salam', 'jambon'],
    name: { en: 'ham or sausage', de: 'Schinken oder Wurst', tr: 'sucuk veya jambon' },
  },
  lemon: {
    words: ['lemon', 'lemons', 'zitrone', 'zitronen', 'limon'],
    name: { en: 'lemon', de: 'Zitrone', tr: 'limon' },
  },
  lentils: {
    words: ['lentils', 'lentil', 'linsen', 'mercimek'],
    name: { en: 'lentils', de: 'Linsen', tr: 'mercimek' },
  },
  milk: { words: ['milk', 'milch', 'sut'], name: { en: 'milk', de: 'Milch', tr: 'süt' } },
  mince: {
    words: ['mince', 'minced', 'hackfleisch', 'hack', 'kiyma'],
    name: { en: 'minced meat', de: 'Hackfleisch', tr: 'kıyma' },
  },
  mushroom: {
    words: ['mushroom', 'mushrooms', 'champignon', 'champignons', 'pilze', 'mantar'],
    name: { en: 'mushrooms', de: 'Pilze', tr: 'mantar' },
  },
  oats: {
    words: ['oats', 'oatmeal', 'porridge', 'haferflocken', 'hafer', 'yulaf'],
    name: { en: 'oats', de: 'Haferflocken', tr: 'yulaf' },
  },
  onion: {
    words: ['onion', 'onions', 'zwiebel', 'zwiebeln', 'sogan'],
    name: { en: 'onions', de: 'Zwiebeln', tr: 'soğan' },
  },
  pasta: {
    words: ['pasta', 'spaghetti', 'penne', 'fusilli', 'macaroni', 'nudeln', 'makarna', 'eriste'],
    name: { en: 'pasta', de: 'Nudeln', tr: 'makarna' },
  },
  pepper: {
    words: ['paprika', 'bell pepper', 'peppers', 'biber'],
    name: { en: 'peppers', de: 'Paprika', tr: 'biber' },
  },
  potato: {
    words: ['potato', 'potatoes', 'kartoffel', 'kartoffeln', 'patates'],
    name: { en: 'potatoes', de: 'Kartoffeln', tr: 'patates' },
  },
  rice: {
    words: ['rice', 'reis', 'pirinc', 'basmati', 'jasmine'],
    name: { en: 'rice', de: 'Reis', tr: 'pirinç' },
  },
  spinach: { words: ['spinach', 'spinat', 'ispanak'], name: { en: 'spinach', de: 'Spinat', tr: 'ıspanak' } },
  tomato: {
    words: ['tomato', 'tomatoes', 'tomate', 'tomaten', 'domates'],
    name: { en: 'tomatoes', de: 'Tomaten', tr: 'domates' },
  },
  tortilla: {
    words: ['tortilla', 'tortillas', 'wraps', 'wrap', 'lavas', 'durum'],
    name: { en: 'tortillas', de: 'Tortillas', tr: 'lavaş' },
  },
  yogurt: {
    words: ['yogurt', 'yoghurt', 'joghurt', 'skyr'],
    name: { en: 'yoghurt', de: 'Joghurt', tr: 'yoğurt' },
  },
  zucchini: {
    words: ['zucchini', 'courgette', 'courgettes', 'kabak'],
    name: { en: 'courgette', de: 'Zucchini', tr: 'kabak' },
  },
};

const INGREDIENT_KEYS = Object.keys(INGREDIENTS) as IngredientKey[];

export interface RecipeText {
  title: string;
  steps: readonly string[];
}

export interface Recipe {
  id: string;
  minutes: number;
  /** Main ingredients. Salt, oil, flour, sugar and spices are taken to be at home. */
  ingredients: readonly IngredientKey[];
  text: Record<RecipeLanguage, RecipeText>;
}

function wordMatches(token: string, word: string): boolean {
  if (token === word) return true;
  return word.length >= 4 && (token.startsWith(word) || token.endsWith(word));
}

/** Ingredients a pantry item's name points to, such as `milk` for "Bio Vollmilch 3,5 %". */
export function ingredientsOf(name: string): IngredientKey[] {
  const folded = foldForSearch(name);
  const tokens = folded.split(/[^a-z0-9]+/).filter(Boolean);
  return INGREDIENT_KEYS.filter((key) =>
    INGREDIENTS[key].words.some((word) =>
      word.includes(' ') ? folded.includes(word) : tokens.some((token) => wordMatches(token, word)),
    ),
  );
}

export interface IngredientUse {
  ingredient: IngredientKey;
  item: PantryItem;
  daysLeft: number;
}

export interface RecipeSuggestion {
  recipe: Recipe;
  /** Ingredients the pantry has, each with the item that soonest needs using. */
  uses: IngredientUse[];
  missing: IngredientKey[];
  /** Uses at least one item that expires soon. */
  usesExpiring: boolean;
}

/** An item that expires soon counts three times as much as one with time to spare. */
const SOON_WEIGHT = 3;

/**
 * Recipes that use what is in the pantry, those rescuing items that expire soon first.
 * Expired items are left out: the app should not suggest cooking with them.
 */
export function suggestRecipes(
  recipes: readonly Recipe[],
  items: readonly PantryItem[],
  today: LocalDate,
): RecipeSuggestion[] {
  const best = new Map<IngredientKey, IngredientUse>();
  for (const item of items) {
    if (item.state !== 'active') continue;
    const daysLeft = daysUntilExpiry(item.expiryDate, today);
    if (daysLeft < 0) continue;
    for (const ingredient of ingredientsOf(item.name)) {
      const current = best.get(ingredient);
      if (!current || daysLeft < current.daysLeft) best.set(ingredient, { ingredient, item, daysLeft });
    }
  }

  const scored = recipes.flatMap((recipe) => {
    const uses = recipe.ingredients.flatMap((key) => {
      const use = best.get(key);
      return use ? [use] : [];
    });
    if (uses.length === 0) return [];
    const missing = recipe.ingredients.filter((key) => !best.has(key));
    const score = uses.reduce((sum, use) => sum + (use.daysLeft <= SOON_THRESHOLD_DAYS ? SOON_WEIGHT : 1), 0);
    const usesExpiring = uses.some((use) => use.daysLeft <= SOON_THRESHOLD_DAYS);
    return [
      { recipe, uses, missing, usesExpiring, score, coverage: uses.length / recipe.ingredients.length },
    ];
  });

  scored.sort(
    (a, b) =>
      b.score - a.score ||
      b.coverage - a.coverage ||
      a.recipe.minutes - b.recipe.minutes ||
      a.recipe.id.localeCompare(b.recipe.id),
  );
  return scored.map(({ recipe, uses, missing, usesExpiring }) => ({ recipe, uses, missing, usesExpiring }));
}

export function findRecipe(recipes: readonly Recipe[], id: string): Recipe | undefined {
  return recipes.find((recipe) => recipe.id === id);
}
