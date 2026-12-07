import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { Alert } from 'react-native';

import type { ItemOutcome, PantryItem } from '@/domain/pantry';
import { useToastStore } from '@/state/toastStore';

import { useConsumeItem, useRemoveItem, useUndoConsume } from './queries';

/**
 * The item actions every screen offers, each with its confirmation: a toast
 * with undo for used / wasted, a dialog before deleting.
 */
export function useItemActions() {
  const { t } = useTranslation();
  const consumeItem = useConsumeItem();
  const undoConsume = useUndoConsume();
  const removeItem = useRemoveItem();
  const showToast = useToastStore((s) => s.show);

  const consume = useCallback(
    async (item: PantryItem, outcome: ItemOutcome, amount = item.quantity): Promise<boolean> => {
      const result = await consumeItem.mutateAsync({ id: item.id, amount, outcome });
      if (!result) return false;
      const partial = result.kind === 'partial';
      const key = outcome === 'used' ? 'Used' : 'Wasted';
      showToast({
        message: partial
          ? t(`pantry.marked${key}Partial`, { count: result.amount, name: item.name })
          : t(`pantry.marked${key}`, { name: item.name }),
        actionLabel: t('common.undo'),
        onAction: () => undoConsume.mutate(result),
      });
      return true;
    },
    [consumeItem, undoConsume, showToast, t],
  );

  /** Asks first; resolves to `true` when the item was deleted. */
  const remove = useCallback(
    (item: PantryItem) =>
      new Promise<boolean>((resolve) => {
        Alert.alert(
          t('pantry.deleteConfirmTitle'),
          t('pantry.deleteConfirmBody', { name: item.name }),
          [
            { text: t('common.cancel'), style: 'cancel', onPress: () => resolve(false) },
            {
              text: t('common.delete'),
              style: 'destructive',
              onPress: () =>
                removeItem.mutate(item.id, {
                  onSuccess: () => resolve(true),
                  onError: () => resolve(false),
                }),
            },
          ],
          { cancelable: true, onDismiss: () => resolve(false) },
        );
      }),
    [removeItem, t],
  );

  return { consume, remove, isPending: consumeItem.isPending };
}
