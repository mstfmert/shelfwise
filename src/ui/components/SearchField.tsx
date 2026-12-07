import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Pressable, StyleSheet, TextInput, View } from 'react-native';

import { MIN_TOUCH_TARGET, radius, spacing, typography, usePalette } from '../theme';

interface SearchFieldProps {
  value: string;
  onChangeText: (value: string) => void;
  placeholder: string;
  clearLabel: string;
  testID?: string;
}

export function SearchField({ value, onChangeText, placeholder, clearLabel, testID }: SearchFieldProps) {
  const palette = usePalette();
  return (
    <View style={[styles.field, { backgroundColor: palette.surfaceMuted }]}>
      <MaterialCommunityIcons
        name="magnify"
        size={22}
        color={palette.textMuted}
        importantForAccessibility="no"
      />
      <TextInput
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor={palette.textMuted}
        accessibilityLabel={placeholder}
        accessibilityRole="search"
        returnKeyType="search"
        autoCorrect={false}
        style={[styles.input, { color: palette.text }]}
        testID={testID}
      />
      {value.length > 0 ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={clearLabel}
          onPress={() => onChangeText('')}
          style={styles.clear}
          testID={testID ? `${testID}-clear` : undefined}
        >
          <MaterialCommunityIcons name="close-circle" size={20} color={palette.textMuted} />
        </Pressable>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    minHeight: MIN_TOUCH_TARGET,
    borderRadius: radius.md,
    paddingLeft: spacing.md,
    gap: spacing.sm,
  },
  input: { ...typography.body, flex: 1, paddingVertical: spacing.sm },
  clear: {
    width: MIN_TOUCH_TARGET,
    height: MIN_TOUCH_TARGET,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
