export type NutrientLevel = 'low' | 'moderate' | 'high';
export type LevelledNutrient = 'fat' | 'saturatedFat' | 'sugars' | 'salt';

interface Thresholds {
  /** At or below this many grams per 100 g / 100 ml the level is low. */
  low: number;
  /** Above this many grams the level is high. */
  high: number;
}

/**
 * Front-of-pack "traffic light" thresholds of the UK Food Standards Agency,
 * also used by Open Food Facts. Drinks use half the food thresholds.
 */
const FOOD_THRESHOLDS: Record<LevelledNutrient, Thresholds> = {
  fat: { low: 3, high: 17.5 },
  saturatedFat: { low: 1.5, high: 5 },
  sugars: { low: 5, high: 22.5 },
  salt: { low: 0.3, high: 1.5 },
};

export function nutrientLevel(
  nutrient: LevelledNutrient,
  per100: number,
  isBeverage: boolean,
): NutrientLevel {
  const { low, high } = FOOD_THRESHOLDS[nutrient];
  const factor = isBeverage ? 0.5 : 1;
  if (per100 <= low * factor) return 'low';
  if (per100 > high * factor) return 'high';
  return 'moderate';
}
