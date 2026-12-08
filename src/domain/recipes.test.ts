import { addDays, type LocalDate } from './dates';
import type { PantryItem } from './pantry';
import { RECIPES } from './recipeCatalog';
import { INGREDIENTS, ingredientsOf, suggestRecipes, type Recipe } from './recipes';

const today = '2026-12-08' as LocalDate;
let nextId = 1;

function item(name: string, daysLeft: number, overrides: Partial<PantryItem> = {}): PantryItem {
  return {
    id: nextId++,
    barcode: null,
    name,
    brand: null,
    imageUrl: null,
    quantity: 1,
    expiryDate: addDays(today, daysLeft),
    addedAt: today,
    location: 'fridge',
    priceCents: null,
    state: 'active',
    resolvedAt: null,
    ...overrides,
  };
}

const recipe = (id: string, ingredients: Recipe['ingredients'], minutes = 10): Recipe => ({
  id,
  minutes,
  ingredients,
  text: {
    en: { title: id, steps: ['Cook.'] },
    de: { title: id, steps: ['Kochen.'] },
    tr: { title: id, steps: ['Pişir.'] },
  },
});

describe('ingredientsOf', () => {
  it.each([
    ['Bio Vollmilch 3,5 %', ['milk']],
    ['Tam Yağlı Süt', ['milk']],
    ['Free range eggs', ['egg']],
    ['Eier Größe M', ['egg']],
    ['Köy Yumurtası', ['egg']],
    ['Cherrytomaten', ['tomato']],
    ['Hähnchenbrustfilet', ['chicken']],
    ['Beyaz Peynir', ['cheese']],
    ['Frischkäse', ['cheese']],
    ['Schlagsahne 30 %', ['cream']],
    ['Red bell pepper', ['pepper']],
    ['Kırmızı Mercimek', ['lentils']],
  ])('finds %s', (name, expected) => {
    expect(ingredientsOf(name)).toEqual(expected);
  });

  it('does not see an egg in every word containing "ei"', () => {
    expect(ingredientsOf('Weizenmehl')).toEqual([]);
    expect(ingredientsOf('Nutella')).toEqual([]);
  });

  it('finds every ingredient a name points to', () => {
    expect(ingredientsOf('Tomato and garlic pasta sauce')).toEqual(['garlic', 'pasta', 'tomato']);
  });
});

describe('suggestRecipes', () => {
  const recipes = [
    recipe('omelette', ['egg', 'cheese']),
    recipe('pancakes', ['milk', 'egg', 'butter']),
    recipe('soup', ['potato', 'onion']),
  ];

  it('puts recipes that rescue soon-expiring food first', () => {
    const items = [item('Milk', 1), item('Eggs', 20), item('Gouda', 20)];
    const suggestions = suggestRecipes(recipes, items, today);
    expect(suggestions.map((s) => s.recipe.id)).toEqual(['pancakes', 'omelette']);
    expect(suggestions[0]).toMatchObject({ usesExpiring: true, missing: ['butter'] });
    expect(suggestions[1]).toMatchObject({ usesExpiring: false, missing: [] });
  });

  it('pairs each ingredient with the item that needs using first', () => {
    const soon = item('Eier', 2);
    const [first] = suggestRecipes(recipes, [item('Eggs', 9), soon], today);
    expect(first?.uses).toEqual([{ ingredient: 'egg', item: soon, daysLeft: 2 }]);
  });

  it('leaves out expired and used items', () => {
    const items = [item('Milk', -1), item('Potatoes', 3, { state: 'used' })];
    expect(suggestRecipes(recipes, items, today)).toEqual([]);
  });

  it('prefers the recipe with less missing, then the quicker one', () => {
    const quick = recipe('quick', ['onion', 'carrot'], 5);
    const slow = recipe('slow', ['onion', 'carrot'], 50);
    const items = [item('Onions', 10), item('Carrots', 10)];
    const ids = suggestRecipes([slow, recipes[2] as Recipe, quick], items, today).map((s) => s.recipe.id);
    expect(ids).toEqual(['quick', 'slow', 'soup']);
  });
});

describe('recipe catalog', () => {
  it('has unique ids', () => {
    const ids = RECIPES.map((r) => r.id);
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('is written in every language with the same number of steps', () => {
    for (const r of RECIPES) {
      const counts = (['en', 'de', 'tr'] as const).map((lang) => {
        expect(r.text[lang].title.trim()).not.toBe('');
        r.text[lang].steps.forEach((step) => expect(step.trim()).not.toBe(''));
        return r.text[lang].steps.length;
      });
      expect(new Set(counts).size).toBe(1);
      expect(counts[0]).toBeGreaterThanOrEqual(3);
    }
  });

  it('only uses known ingredients, and uses each of them somewhere', () => {
    const used = new Set(RECIPES.flatMap((r) => r.ingredients));
    for (const key of used) expect(INGREDIENTS[key]).toBeDefined();
    expect([...used].sort()).toEqual(Object.keys(INGREDIENTS).sort());
  });

  it('finds something to cook from a typical fridge', () => {
    const fridge = [item('Vollmilch', 2), item('Eier', 6), item('Gouda', 10), item('Tomaten', 1)];
    const suggestions = suggestRecipes(RECIPES, fridge, today);
    expect(suggestions.length).toBeGreaterThan(3);
    expect(suggestions[0]?.usesExpiring).toBe(true);
  });
});
