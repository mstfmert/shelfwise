import { StyleSheet, View } from 'react-native';
import { useTranslation } from 'react-i18next';

import { haptics } from '../haptics';
import { spacing, usePalette } from '../theme';
import { AppText } from './AppText';
import { Button } from './Button';

interface StepperProps {
  value: number;
  min: number;
  max: number;
  onChange: (value: number) => void;
  label: string;
  testIDPrefix: string;
}

/** A number with minus / plus buttons. Screen readers get one adjustable control. */
export function Stepper({ value, min, max, onChange, label, testIDPrefix }: StepperProps) {
  const { t } = useTranslation();
  const palette = usePalette();
  const set = (next: number) => {
    const clamped = Math.min(max, Math.max(min, next));
    if (clamped !== value) haptics.selection();
    onChange(clamped);
  };
  return (
    <View
      style={styles.stepper}
      accessible
      accessibilityRole="adjustable"
      accessibilityLabel={label}
      accessibilityValue={{ min, max, now: value, text: t('addItem.quantityValue', { count: value }) }}
      accessibilityActions={[{ name: 'increment' }, { name: 'decrement' }]}
      onAccessibilityAction={({ nativeEvent }) => {
        if (nativeEvent.actionName === 'increment') set(value + 1);
        if (nativeEvent.actionName === 'decrement') set(value - 1);
      }}
    >
      <Button
        label={t('addItem.decrease')}
        icon="minus"
        iconOnly
        variant="tonal"
        compact
        disabled={value <= min}
        onPress={() => set(value - 1)}
        testID={`${testIDPrefix}-decrease`}
      />
      <AppText
        variant="title"
        style={[styles.value, { borderColor: palette.hairline }]}
        testID={`${testIDPrefix}-value`}
      >
        {value}
      </AppText>
      <Button
        label={t('addItem.increase')}
        icon="plus"
        iconOnly
        variant="tonal"
        compact
        disabled={value >= max}
        onPress={() => set(value + 1)}
        testID={`${testIDPrefix}-increase`}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  stepper: { flexDirection: 'row', alignItems: 'center', gap: spacing.lg },
  value: { minWidth: 48, textAlign: 'center' },
});
