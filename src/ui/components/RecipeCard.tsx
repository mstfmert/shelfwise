import { MaterialCommunityIcons } from '@expo/vector-icons';
import { useTranslation } from 'react-i18next';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';

import type { RecipeLanguage, RecipeSuggestion } from '@/domain/recipes';

import { radius, spacing, usePalette } from '../theme';
import { AppText } from './AppText';
import { Card } from './Card';

interface RecipeCardProps {
  suggestion: RecipeSuggestion;
  language: RecipeLanguage;
  onPress: () => void;
  style?: StyleProp<ViewStyle>;
  testID?: string;
}

/** A suggested recipe: its name, time, and which pantry items it uses up. */
export function RecipeCard({ suggestion, language, onPress, style, testID }: RecipeCardProps) {
  const { t } = useTranslation();
  const palette = usePalette();
  const { recipe, uses, missing, usesExpiring } = suggestion;
  const title = recipe.text[language].title;
  const names = uses.map((use) => use.item.name).join(', ');
  const minutes = t('recipes.minutes', { count: recipe.minutes });
  const missingText =
    missing.length === 0 ? t('recipes.haveAll') : t('recipes.missingCount', { count: missing.length });

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[title, minutes, t('recipes.uses', { names }), missingText].join('. ')}
      onPress={onPress}
      style={({ pressed }) => [style, pressed && styles.pressed]}
      testID={testID}
    >
      <Card style={styles.card}>
        <View style={styles.top}>
          <View
            style={[
              styles.well,
              { backgroundColor: usesExpiring ? palette.status.soon.background : palette.primaryContainer },
            ]}
          >
            <MaterialCommunityIcons
              name={usesExpiring ? 'timer-sand' : 'silverware-fork-knife'}
              size={20}
              color={usesExpiring ? palette.status.soon.text : palette.onPrimaryContainer}
              importantForAccessibility="no"
            />
          </View>
          <View style={styles.meta}>
            <MaterialCommunityIcons
              name="clock-outline"
              size={16}
              color={palette.textMuted}
              importantForAccessibility="no"
            />
            <AppText variant="caption" muted>
              {minutes}
            </AppText>
          </View>
        </View>
        <AppText variant="bodyStrong" numberOfLines={2}>
          {title}
        </AppText>
        <AppText variant="caption" muted numberOfLines={2}>
          {t('recipes.uses', { names })}
        </AppText>
        <AppText variant="caption" color={missing.length === 0 ? palette.primary : palette.textMuted}>
          {missingText}
        </AppText>
      </Card>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  pressed: { opacity: 0.85 },
  card: { gap: spacing.sm, flex: 1 },
  top: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  well: { width: 36, height: 36, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center' },
  meta: { flexDirection: 'row', alignItems: 'center', gap: spacing.xs },
});
