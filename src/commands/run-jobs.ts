import { STOP_REASON, takeStopRequests, watchControl } from '#/actions';
import { afterPlanLimit } from './earlier-for.ts';
import { runPastLimits, waitForResume, type PauseGate } from '#/pause';
import { runPool } from '#/pool';
import {
  notStartedRecord,
  trackRun,
  type ReadCommits,
  type ReadDiff,
  type SaveRecord,
  type TrackedRun,
} from '#/run-state';
import { createHostShell } from '#/exec';
import { withSlot, type Slots } from '#/slots';
import { NotStartedError, WAIT_REASON, type Job, type RunRecord, type Runner } from '#/shared';
import { takeMainChanges } from '#/main-notes';
import { areaHold } from './area-hold.ts';
import { budgetGrace } from './budget-grace.ts';
import { overlapsFor } from './overlaps-for.ts';
import { cachedBaseCheck } from './cached-base-check.ts';
import { BUDGET_GRACE_MS, MACHINE_PATHS, PULL_HOLD_POLL_MS } from './constants.ts';
import { withHostHooks } from './host-hooks.ts';
import { withRunEnv } from './with-run-env.ts';
import type { PullHold } from './pull-hold.ts';
import { waitForPulls } from './wait-for-pulls.ts';

// Runs the batch's jobs in the pool, each once a machine-wide slot is free too.
// An issue waits while another in the batch holds one of its areas.
// An issue also waits while an open sandwright pull request holds one of its areas.
// Each job also stops alone, on a control request for its id.
// Each run gets its slot, and SANDWRIGHT_RUN_ID, _SLOT and _PORT_BASE in its env, host hooks included.
// Once the budget runs out, no run starts: a running one gets BUDGET_GRACE_MS to finish.
// At the agent's plan limit, runs pause and queued runs wait, across every batch, until it resets.
export const runJobs = async ({
  items,
  limit,
  signal,
  budget,
  runner,
  save,
  control,
  slots,
  pause,
  readDiff,
  readCommits,
  readRecords,
  pullHold,
  pullHoldMs = PULL_HOLD_POLL_MS,
  shellFor = createHostShell,
}: {
  items: readonly { job: Job; record: RunRecord }[];
  limit: number;
  signal: AbortSignal;
  budget?: AbortSignal;
  runner: Runner;
  save: SaveRecord;
  control: { dir: string; since: string; intervalMs?: number };
  slots: Slots;
  pause: PauseGate;
  readDiff?: ReadDiff;
  readCommits?: ReadCommits;
  // The records of every run, to find the ones that change the same files.
  readRecords?: () => Promise<readonly RunRecord[]>;
  pullHold?: PullHold;
  pullHoldMs?: number;
  shellFor?: typeof createHostShell;
}): Promise<readonly (TrackedRun | Error)[]> => {
  const entries = items.map((item) => ({ ...item, stop: new AbortController() }));
  const stopRun = (runId: string) =>
    entries.find(({ record }) => record.id === runId)?.stop.abort(new Error(STOP_REASON));
  const watcher = watchControl({
    ...control,
    runIds: entries.map(({ record }) => record.id),
    onStop: stopRun,
  });
  const grace = budgetGrace({ budget, ms: BUDGET_GRACE_MS });
  // The pool starts the first ones at once: the rest wait for --parallel.
  await Promise.all(
    items
      .slice(limit)
      .map(({ record }) =>
        save({ ...record, waitingFor: { reason: WAIT_REASON.parallel, limit } }),
      ),
  );
  try {
    return await runPool(
      {
        items: entries,
        limit,
        hold: areaHold,
        onHold: ({ record }, held) =>
          // Only a reason shown while it waits: a failed write mustn't stop the batch.
          save({ ...record, waitingFor: { reason: WAIT_REASON.area, ...held } }).catch(() => {}),
      },
      async ({ job, record, stop }) => {
        // A request can land between polls: check once more before the job starts.
        const stops = await takeStopRequests({ ...control, runIds: [record.id] }).catch(() => []);
        stops.forEach(stopRun);
        const waitSignal = AbortSignal.any([signal, stop.signal, ...(budget ? [budget] : [])]);
        const jobSignal = AbortSignal.any([signal, stop.signal, grace.signal]);
        if (pullHold !== undefined) {
          await waitForPulls({
            hold: pullHold,
            job,
            record,
            save,
            signal: waitSignal,
            pollMs: pullHoldMs,
          });
        }
        // Stopped while it waits, the run still starts, to record the stop.
        await waitForResume({ gate: pause, signal: waitSignal }).catch(() => {});
        return withSlot(
          {
            slots,
            holder: { pid: process.pid, runId: record.id },
            signal: waitSignal,
            onWait: () =>
              save({
                ...record,
                waitingFor: { reason: WAIT_REASON.machine, limit: slots.max ?? 0 },
              }),
          },
          async (slot) => {
            if (budget?.aborted === true) {
              await save(notStartedRecord({ record, now: new Date().toISOString() }));
              return new NotStartedError();
            }
            const own = withRunEnv({ job, runId: record.id, slot });
            const shell = shellFor({ cwd: own.repo, env: own.env });
            return withHostHooks(
              {
                hooks: { beforeRun: own.beforeRun ?? [], afterRun: own.afterRun ?? [] },
                run: shell,
                warn: console.warn,
              },
              () =>
                trackRun(
                  { record, save, signal: jobSignal, readDiff, readCommits },
                  (trackers, track) =>
                    runPastLimits({ gate: pause, signal: jobSignal, track }, (resumed) =>
                      runner(resumed ? afterPlanLimit(own) : own, {
                        signal: jobSignal,
                        ...trackers,
                        mainChanges: () => takeMainChanges({ dir: control.dir, runId: record.id }),
                        ...overlapsFor({ runId: record.id, readRecords }),
                        baseCheck: cachedBaseCheck({ dir: MACHINE_PATHS.preflightDir, job: own }),
                      }),
                    ),
                ),
            );
          },
        );
      },
    );
  } finally {
    watcher.close();
    grace.clear();
  }
};
