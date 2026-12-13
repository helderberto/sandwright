import { readCsrfToken } from '@/lib/run-actions';
import { createAct, createBulk, createResolve } from '@/lib/run-writers';
import type { RunRecord } from '@/lib/types';

import { useActivity } from './use-activity';
import { useNotificationSteps } from './use-notification-actions';
import { useQuickActs } from './use-quick-acts';
import { useToasts } from './use-toasts';

// Every way the page writes, all through the write guard's token, and the toasts they show.
// A notification action's step comes in here too, as a tap on the run's card.
export const usePageWriters = (runs: readonly RunRecord[]) => {
  const toaster = useToasts();
  const activity = useActivity(toaster.loading);
  const writer = { token: readCsrfToken(), show: toaster.show, activity };
  const quick = useQuickActs({ writer, runs });
  useNotificationSteps(quick);
  return {
    toaster,
    pending: activity.pending,
    onResolve: createResolve(writer),
    onAct: createAct(writer),
    onBulk: createBulk(writer),
    quick,
  };
};
