import { useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';
import { useTranslation } from 'react-i18next';

import { productName } from '@/api/product';
import { useBatchStore } from '@/state/batchStore';
import { useToastStore } from '@/state/toastStore';
import { haptics } from '@/ui/haptics';

import { useRepositories } from './database';
import { loadProduct } from './productLoader';
import { queryKeys, shouldRetryProduct } from './queries';
import { useToday } from './useToday';

/**
 * Adds a scanned barcode to the batch. The product is looked up first (the
 * cache answers offline); an unknown product goes in without a name, to be
 * named on the review screen.
 */
export function useBatchScan() {
  const { t, i18n } = useTranslation();
  const queryClient = useQueryClient();
  const { productCache } = useRepositories();
  const today = useToday();
  const addDraft = useBatchStore((s) => s.add);
  const showToast = useToastStore((s) => s.show);

  return useCallback(
    async (barcode: string) => {
      haptics.impact();
      const result = await queryClient
        .fetchQuery({
          queryKey: queryKeys.product(barcode),
          queryFn: ({ signal }) => loadProduct(barcode, { cache: productCache, signal }),
          retry: shouldRetryProduct,
          staleTime: 60 * 60 * 1000,
          networkMode: 'always',
        })
        .catch(() => null);
      const product = result?.product;
      const name = product ? (productName(product, i18n.language) ?? '') : '';
      addDraft(
        {
          barcode,
          name,
          brand: product?.brand ?? null,
          imageUrl: product?.imageUrl ?? null,
        },
        today,
      );
      showToast({
        message: name ? t('scan.batchAdded', { name }) : t('scan.batchAddedUnknown', { code: barcode }),
      });
    },
    [queryClient, productCache, i18n.language, addDraft, today, showToast, t],
  );
}
