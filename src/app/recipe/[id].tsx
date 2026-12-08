import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Stack, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useActiveItems, useAddToShoppingList } from '@/data/queries';
import { recipeLanguage } from '@/data/useRecipeSuggestions';
import { useToday } from '@/data/useToday';
import { RECIPES } from '@/domain/recipeCatalog';
import { findRecipe, INGREDIENTS, suggestRecipes, type IngredientKey } from '@/domain/recipes';
import { reportError } from '@/monitoring/sentry';
import { useToastStore } from '@/state/toastStore';
import { AppText } from '@/ui/components/AppText';
import { Button } from '@/ui/components/Button';
import { Card } from '@/ui/components/Card';
import { StateView } from '@/ui/components/StateView';
import { expiryText } from '@/ui/format';
import { haptics } from '@/ui/haptics';
import { radius, spacing, usePalette } from '@/ui/theme';

/** A recipe with what the pantry already has, what is missing, and the steps. */
export default function RecipeScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { t, i18n } = useTranslation();
  const palette = usePalette();
  const insets = useSafeAreaInsets();
  const today = useToday();
  const language = recipeLanguage(i18n.language);
  const { data: items = [] } = useActiveItems();
  const addToList = useAddToShoppingList();
  const showToast = useToastStore((s) => s.show);
  const [added, setAdded] = useState(false);

  const recipe = findRecipe(RECIPES, id);
  const suggestion = useMemo(
    () => (recipe ? suggestRecipes([recipe], items, today)[0] : undefined),
    [recipe, items, today],
  );

  if (!recipe) {
    return <StateView icon="help-circle-outline" title={t('recipes.notFound')} testID="recipe-missing" />;
  }

  const text = recipe.text[language];
  const uses = new Map((suggestion?.uses ?? []).map((use) => [use.ingredient, use]));
  const missing: IngredientKey[] = suggestion?.missing ?? [...recipe.ingredients];

  const addMissing = async () => {
    try {
      for (const key of missing) {
        await addToList.mutateAsync({ name: INGREDIENTS[key].name[language] });
      }
    } catch (error) {
      reportError(error, { area: 'recipe-shopping' });
      showToast({ message: t('addItem.saveError') });
      return;
    }
    haptics.success();
    setAdded(true);
    const message = t('recipes.addedMissing', { count: missing.length });
    AccessibilityInfo.announceForAccessibility(message);
    showToast({ message });
  };

  return (
    <ScrollView
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
      testID="recipe-screen"
    >
      <Stack.Screen options={{ title: text.title }} />
      <View style={styles.meta}>
        <MaterialCommunityIcons name="clock-outline" size={18} color={palette.textMuted} />
        <AppText muted>{t('recipes.minutes', { count: recipe.minutes })}</AppText>
      </View>

      <Card style={styles.card}>
        <AppText variant="heading">{t('recipes.ingredients')}</AppText>
        {recipe.ingredients.map((key) => {
          const use = uses.get(key);
          const name = INGREDIENTS[key].name[language];
          return (
            <View
              key={key}
              style={styles.ingredient}
              accessible
              accessibilityLabel={
                use
                  ? t('recipes.haveLabel', { name, item: use.item.name, expiry: expiryText(t, use.daysLeft) })
                  : t('recipes.missingLabel', { name })
              }
              testID={`ingredient-${key}`}
            >
              <View
                style={[
                  styles.mark,
                  { backgroundColor: use ? palette.primaryContainer : palette.surfaceMuted },
                ]}
              >
                <MaterialCommunityIcons
                  name={use ? 'check' : 'cart-plus'}
                  size={18}
                  color={use ? palette.onPrimaryContainer : palette.textMuted}
                />
              </View>
              <View style={styles.flex}>
                <AppText variant="bodyStrong">{name}</AppText>
                <AppText variant="caption" muted numberOfLines={1}>
                  {use ? `${use.item.name} · ${expiryText(t, use.daysLeft)}` : t('recipes.notInPantry')}
                </AppText>
              </View>
            </View>
          );
        })}
        <AppText variant="caption" muted>
          {t('recipes.staples')}
        </AppText>
        {missing.length > 0 ? (
          <Button
            label={added ? t('recipes.addedButton') : t('recipes.addMissing', { count: missing.length })}
            icon={added ? 'check' : 'cart-plus'}
            variant="tonal"
            loading={addToList.isPending}
            disabled={added}
            onPress={() => void addMissing()}
            testID="recipe-add-missing"
          />
        ) : (
          <AppText color={palette.primary} testID="recipe-have-all">
            {t('recipes.haveAll')}
          </AppText>
        )}
      </Card>

      <Card style={styles.card}>
        <AppText variant="heading">{t('recipes.steps')}</AppText>
        {text.steps.map((step, index) => (
          <View key={index} style={styles.step}>
            <View style={[styles.number, { backgroundColor: palette.primary }]}>
              <AppText variant="label" color={palette.onPrimary}>
                {index + 1}
              </AppText>
            </View>
            <AppText style={styles.flex}>{step}</AppText>
          </View>
        ))}
      </Card>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.lg },
  flex: { flex: 1 },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
  card: { gap: spacing.md },
  ingredient: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  mark: { width: 32, height: 32, borderRadius: radius.pill, alignItems: 'center', justifyContent: 'center' },
  step: { flexDirection: 'row', gap: spacing.md, alignItems: 'flex-start' },
  number: {
    width: 28,
    height: 28,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
