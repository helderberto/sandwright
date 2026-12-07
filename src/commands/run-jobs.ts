import { STOP_REASON, takeStopRequests, watchControl } from '#/actions';
import { runPastLimits, waitForResume, type PauseGate } from '#/pause';
import { runPool } from '#/pool';
import { trackRun, type SaveRecord, type TrackedRun } from '#/run-state';
import { withSlot, type Slots } from '#/slots';
import type { Job, RunRecord, Runner } from '#/shared';

// Runs the batch's jobs in the pool, each once a machine-wide slot is free too.
// Each job also stops alone, on a control request for its id.
// At the agent's plan limit, runs pause and queued runs wait, across every batch, until it resets.
export const runJobs = async ({
  items,
  limit,
  signal,
  runner,
  save,
  control,
  slots,
  pause,
}: {
  items: readonly { job: Job; record: RunRecord }[];
  limit: number;
  signal: AbortSignal;
  runner: Runner;
  save: SaveRecord;
  control: { dir: string; since: string; intervalMs?: number };
  slots: Slots;
  pause: PauseGate;
}): Promise<readonly (TrackedRun | Error)[]> => {
  const entries = items.map((item) => ({ ...item, stop: new AbortController() }));
  const stopRun = (runId: string) =>
    entries.find(({ record }) => record.id === runId)?.stop.abort(new Error(STOP_REASON));
  const watcher = watchControl({
    ...control,
    runIds: entries.map(({ record }) => record.id),
    onStop: stopRun,
  });
  try {
    return await runPool({ items: entries, limit }, async ({ job, record, stop }) => {
      // A request can land between polls: check once more before the job starts.
      const stops = await takeStopRequests({ ...control, runIds: [record.id] }).catch(() => []);
      stops.forEach(stopRun);
      const jobSignal = AbortSignal.any([signal, stop.signal]);
      // Stopped while it waits, the run still starts, to record the stop.
      await waitForResume({ gate: pause, signal: jobSignal }).catch(() => {});
      return withSlot(
        { slots, holder: { pid: process.pid, runId: record.id }, signal: jobSignal },
        () =>
          trackRun({ record, save, signal: jobSignal }, (trackPass, track) =>
            runPastLimits({ gate: pause, signal: jobSignal, track }, () =>
              runner(job, { signal: jobSignal, trackPass }),
            ),
          ),
      );
    });
  } finally {
    watcher.close();
  }
};
