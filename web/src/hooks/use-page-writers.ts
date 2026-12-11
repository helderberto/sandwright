import { readCsrfToken } from '@/lib/run-actions';
import { createAct, createBulk, createResolve } from '@/lib/run-writers';
import type { RunRecord } from '@/lib/types';

import { useActivity } from './use-activity';
import { useQuickActs } from './use-quick-acts';
import { useToasts } from './use-toasts';

// Every way the page writes, all through the write guard's token, and the toasts they show.
export const usePageWriters = (runs: readonly RunRecord[]) => {
  const toaster = useToasts();
  const activity = useActivity(toaster.loading);
  const writer = { token: readCsrfToken(), show: toaster.show, activity };
  return {
    toaster,
    pending: activity.pending,
    onResolve: createResolve(writer),
    onAct: createAct(writer),
    onBulk: createBulk(writer),
    quick: useQuickActs({ writer, runs }),
  };
};
