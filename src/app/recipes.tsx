import { router } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { FlatList, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { useRecipeSuggestions } from '@/data/useRecipeSuggestions';
import { AppText } from '@/ui/components/AppText';
import { RecipeCard } from '@/ui/components/RecipeCard';
import { Skeleton } from '@/ui/components/Skeleton';
import { StateView } from '@/ui/components/StateView';
import { radius, spacing } from '@/ui/theme';

/** Every recipe that uses something in the pantry, food that expires soon first. */
export default function RecipesScreen() {
  const { t } = useTranslation();
  const insets = useSafeAreaInsets();
  const { suggestions, isPending, language } = useRecipeSuggestions();

  if (isPending) {
    return (
      <View style={styles.content}>
        <Skeleton height={140} radius={radius.lg} />
        <Skeleton height={140} radius={radius.lg} />
      </View>
    );
  }

  return (
    <FlatList
      data={suggestions}
      keyExtractor={(item) => item.recipe.id}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + spacing.xl }]}
      ListHeaderComponent={suggestions.length > 0 ? <AppText muted>{t('recipes.intro')}</AppText> : undefined}
      ListEmptyComponent={
        <StateView
          icon="silverware-fork-knife"
          title={t('recipes.emptyTitle')}
          body={t('recipes.emptyBody')}
          testID="recipes-empty"
        />
      }
      renderItem={({ item, index }) => (
        <RecipeCard
          suggestion={item}
          language={language}
          onPress={() => router.push({ pathname: '/recipe/[id]', params: { id: item.recipe.id } })}
          testID={`recipe-${index}`}
        />
      )}
      testID="recipes-screen"
    />
  );
}

const styles = StyleSheet.create({
  content: { padding: spacing.lg, gap: spacing.md },
});
