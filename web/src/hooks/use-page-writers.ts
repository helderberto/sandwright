import { createAct, createBulk, createResolve, readCsrfToken } from '@/lib/run-actions';
import type { RunRecord } from '@/lib/types';

import { useQuickActs } from './use-quick-acts';
import { useToasts } from './use-toasts';

// Every way the page writes, all through the write guard's token, and the toasts they show.
export const usePageWriters = (runs: readonly RunRecord[]) => {
  const toaster = useToasts();
  const writer = { token: readCsrfToken(), show: toaster.show };
  return {
    toaster,
    onResolve: createResolve(writer),
    onAct: createAct(writer),
    onBulk: createBulk(writer),
    quick: useQuickActs({ writer, runs }),
  };
};
