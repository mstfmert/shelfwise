import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

import { RECIPES } from '@/domain/recipeCatalog';
import { suggestRecipes, type RecipeLanguage } from '@/domain/recipes';

import { useActiveItems } from './queries';
import { useToday } from './useToday';

export function recipeLanguage(language: string): RecipeLanguage {
  return language === 'de' || language === 'tr' ? language : 'en';
}

/** Recipes for what is in the pantry, food that expires soon first. */
export function useRecipeSuggestions() {
  const { i18n } = useTranslation();
  const today = useToday();
  const { data: items, isPending } = useActiveItems();
  const suggestions = useMemo(() => suggestRecipes(RECIPES, items ?? [], today), [items, today]);
  return { suggestions, isPending, language: recipeLanguage(i18n.language) };
}
