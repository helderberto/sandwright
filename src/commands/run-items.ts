import type { PauseGate } from '#/pause';
import { publishedRecord, type SaveRecord, type TrackedRun } from '#/run-state';
import type { Job, RunRecord, Runner, Updater } from '#/shared';
import type { Slots } from '#/slots';
import type { RunReport } from '#/summary';
import { publishReports, type Landing } from './publish-reports.ts';
import { runJobs } from './run-jobs.ts';

export interface RunContext {
  readonly runner: Runner;
  // Brings a finished run's branch up to date with main before its pull request merges.
  readonly updater: Updater;
  readonly signal: AbortSignal;
  readonly save: SaveRecord;
  readonly controlDir: string;
  readonly landing: Landing;
  readonly slots: Slots;
  // Landing was tried for these runs: sandwright resume must not land them again.
  readonly landed: (runIds: readonly string[]) => void;
  readonly pause: PauseGate;
}

const outcomeOf = (tracked: TrackedRun | Error | undefined) => {
  if (tracked === undefined) {
    return new Error('No outcome');
  }
  return tracked instanceof Error ? tracked : tracked.outcome;
};

// Runs the items, lands what finished, and records each pull request.
export const runItems = async ({
  items,
  limit,
  since,
  context,
}: {
  items: readonly { job: Job; record: RunRecord }[];
  limit: number;
  since: string;
  context: RunContext;
}): Promise<readonly RunReport[]> => {
  const { runner, signal, save, controlDir, landing, slots, pause } = context;
  const tracked = await runJobs({
    items,
    limit,
    signal,
    runner,
    save,
    control: { dir: controlDir, since },
    slots,
    pause,
  });
  const reports = await publishReports({
    reports: items.map(({ job }, i) => ({ job, outcome: outcomeOf(tracked[i]) })),
    ...landing,
    update: (input) => context.updater(input, signal),
  });
  context.landed(items.map(({ record }) => record.id));
  await Promise.all(
    tracked.map((finished, i) => {
      const report = reports[i];
      const pr = report?.pr;
      return finished instanceof Error || pr === undefined
        ? undefined
        : save(publishedRecord({ record: finished.record, pr, merge: report?.merge }));
    }),
  );
  return reports;
};
