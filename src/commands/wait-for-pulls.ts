import { setTimeout } from 'node:timers/promises';
import type { Job, RunRecord } from '#/shared';
import type { PullHold } from './pull-hold.ts';

// Holds a run while an open sandwright pull request shares one of its areas.
// A failed check of GitHub never holds it, and neither does a stop.
export const waitForPulls = async ({
  hold,
  job,
  record,
  save,
  signal,
  pollMs,
}: {
  hold: PullHold;
  job: Job;
  record: RunRecord;
  save: (record: RunRecord) => Promise<void>;
  signal: AbortSignal;
  pollMs: number;
}): Promise<void> => {
  const held = signal.aborted ? null : await hold(job).catch(() => null);
  if (held === null) {
    return;
  }
  await save({ ...record, waitingFor: held }).catch(() => {});
  await setTimeout(pollMs, undefined, { signal }).catch(() => undefined);
  return waitForPulls({ hold, job, record, save, signal, pollMs });
};
