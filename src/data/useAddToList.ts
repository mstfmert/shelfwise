import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';
import { AccessibilityInfo } from 'react-native';

import type { NewShoppingItem } from '@/domain/shopping';
import { reportError } from '@/monitoring/sentry';
import { useToastStore } from '@/state/toastStore';
import { haptics } from '@/ui/haptics';

import { useAddToShoppingList } from './queries';

/** Puts an item on the shopping list and says whether it was new or already there. */
export function useAddToList() {
  const { t } = useTranslation();
  const addItem = useAddToShoppingList();
  const showToast = useToastStore((s) => s.show);
  const { mutate } = addItem;

  const add = useCallback(
    (item: NewShoppingItem) => {
      mutate(item, {
        onSuccess: ({ merged }) => {
          haptics.success();
          const message = merged
            ? t('shopping.mergedToList', { name: item.name })
            : t('shopping.addedToList', { name: item.name });
          AccessibilityInfo.announceForAccessibility(message);
          showToast({ message });
        },
        onError: (error) => {
          reportError(error, { area: 'shopping' });
          showToast({ message: t('addItem.saveError') });
        },
      });
    },
    [mutate, showToast, t],
  );

  return { add, isPending: addItem.isPending };
}
