import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';

import type { NovaGroup, NutriScoreGrade } from '@/api/product';

import { novaColors, nutriScoreColors, radius, spacing, usePalette } from '../theme';
import { AppText } from './AppText';

const GRADES: NutriScoreGrade[] = ['a', 'b', 'c', 'd', 'e'];

/**
 * The five-letter Nutri-Score scale with the product's grade enlarged. Colour
 * is never the only signal: the active letter is bigger and the whole badge
 * reads as one sentence ("Nutri-Score D") to screen readers.
 */
export function NutriScoreBadge({ grade }: { grade: NutriScoreGrade | null }) {
  const { t } = useTranslation();
  const palette = usePalette();
  const label = grade
    ? t('product.nutriScoreLabel', { grade: grade.toUpperCase() })
    : t('product.nutriScoreUnknown');
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} testID="nutriscore-badge">
      <AppText variant="label" muted>
        {t('product.nutriScore')}
      </AppText>
      <View style={styles.scale} importantForAccessibility="no-hide-descendants">
        {GRADES.map((g) => {
          const active = g === grade;
          const colors = nutriScoreColors[g];
          return (
            <View
              key={g}
              style={[
                styles.grade,
                { backgroundColor: colors.background, opacity: grade && !active ? 0.35 : 1 },
                active && styles.activeGrade,
              ]}
            >
              <AppText variant={active ? 'heading' : 'label'} color={colors.text} maxFontSizeMultiplier={1.6}>
                {g.toUpperCase()}
              </AppText>
            </View>
          );
        })}
      </View>
      {!grade ? (
        <AppText variant="caption" color={palette.textMuted}>
          {t('product.nutriScoreUnknown')}
        </AppText>
      ) : null}
    </View>
  );
}

export function NovaBadge({ group }: { group: NovaGroup | null }) {
  const { t } = useTranslation();
  const label = group
    ? t('product.novaLabel', { group, description: t(`product.novaDescription.${group}`) })
    : t('product.novaUnknown');
  return (
    <View accessible accessibilityRole="image" accessibilityLabel={label} testID="nova-badge">
      <AppText variant="label" muted>
        {t('product.nova')}
      </AppText>
      <View style={styles.novaRow} importantForAccessibility="no-hide-descendants">
        <View
          style={[
            styles.nova,
            { backgroundColor: group ? novaColors[group].background : undefined },
            !group && styles.novaUnknown,
          ]}
        >
          <AppText variant="heading" color={group ? novaColors[group].text : undefined}>
            {group ?? '?'}
          </AppText>
        </View>
        <AppText variant="caption" style={styles.novaText}>
          {group ? t(`product.novaDescription.${group}`) : t('product.novaUnknown')}
        </AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  scale: { flexDirection: 'row', alignItems: 'center', marginTop: spacing.xs },
  grade: {
    minWidth: 32,
    minHeight: 32,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: spacing.xs,
  },
  activeGrade: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: radius.sm,
    zIndex: 1,
  },
  novaRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm, marginTop: spacing.xs },
  nova: {
    minWidth: 44,
    minHeight: 44,
    borderRadius: radius.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  novaUnknown: { borderWidth: 1.5, borderStyle: 'dashed' },
  novaText: { flex: 1 },
});
