import { STOP_REASON, watchControl } from '#/actions';
import { runPool } from '#/pool';
import { trackRun, type SaveRecord, type TrackedRun } from '#/run-state';
import type { Job, RunRecord, Runner } from '#/shared';

// Runs the batch's jobs in the pool. Each job also stops alone, on a control request for its id.
export const runJobs = async ({
  items,
  limit,
  signal,
  runner,
  save,
  control,
}: {
  items: readonly { job: Job; record: RunRecord }[];
  limit: number;
  signal: AbortSignal;
  runner: Runner;
  save: SaveRecord;
  control: { dir: string; since: string; intervalMs?: number };
}): Promise<readonly (TrackedRun | Error)[]> => {
  const entries = items.map((item) => ({ ...item, stop: new AbortController() }));
  const watcher = watchControl({
    ...control,
    runIds: entries.map(({ record }) => record.id),
    onStop: (runId) =>
      entries.find(({ record }) => record.id === runId)?.stop.abort(new Error(STOP_REASON)),
  });
  try {
    return await runPool({ items: entries, limit }, ({ job, record, stop }) => {
      const jobSignal = AbortSignal.any([signal, stop.signal]);
      return trackRun({ record, save, signal: jobSignal }, () => runner(job, jobSignal));
    });
  } finally {
    watcher.close();
  }
};
