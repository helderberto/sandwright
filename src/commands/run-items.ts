import { recordFlaky } from '#/flaky';
import type { Notes } from '#/notes';
import type { PauseGate } from '#/pause';
import { createHostGit } from '#/exec';
import {
  publishedRecord,
  readDiff,
  readRunRecords,
  revertedRecord,
  type SaveRecord,
  type TrackedRun,
} from '#/run-state';
import type { AgentName, Job, RunRecord, Runner, Updater } from '#/shared';
import type { Slots } from '#/slots';
import type { RunReport } from '#/summary';
import { MACHINE_PATHS } from './constants.ts';
import { pullHoldFor } from './pull-hold.ts';
import { mainCheckFor, type MainGreen } from './main-check-for.ts';
import { mergeOrder } from './merge-order.ts';
import { publishReports, type Landing } from './publish-reports.ts';
import { runJobs } from './run-jobs.ts';
import { tellRunningRuns } from './tell-running-runs.ts';

export interface RunContext {
  readonly runner: Runner;
  // Brings a finished run's branch up to date with main before its pull request merges.
  readonly updater: Updater;
  // Stops the batch at once, as Ctrl-C does.
  readonly signal: AbortSignal;
  // Runs out at the batch's budget: no run starts after, and running ones get a grace.
  readonly budget?: AbortSignal;
  readonly save: SaveRecord;
  readonly controlDir: string;
  readonly landing: Landing;
  readonly slots: Slots;
  // Landing was tried for these runs: sandwright resume must not land them again.
  readonly landed: (runIds: readonly string[]) => void;
  readonly pause: PauseGate;
  // Whether an agent in a fallback chain is logged in. Absent: every one is.
  readonly hasLogin?: (agent: AgentName) => boolean;
  // Posts each run's notes to its issue and pull request as it moves.
  readonly notes: Notes;
  // Checks main after each merge, and reverts a merge that turned it red.
  readonly mainGreen?: MainGreen;
  // Whether main passes its checks right now: a red main is not blamed on the next merge.
  readonly mainIsGreen?: (job: Job) => Promise<boolean>;
  // Issues that other open issues wait for: their branches merge first.
  readonly blocking?: () => Promise<readonly number[]>;
}

const outcomeOf = (tracked: TrackedRun | Error | undefined) => {
  if (tracked === undefined) {
    return new Error('No outcome');
  }
  return tracked instanceof Error ? tracked : tracked.outcome;
};

// The batch goes on when a flaky test can't be recorded: GitHub may be down.
const recordFlakies = ({
  items,
  tracked,
  context,
}: {
  items: readonly { job: Job; record: RunRecord }[];
  tracked: readonly (TrackedRun | Error | undefined)[];
  context: RunContext;
}) =>
  Promise.all(
    items.map(async ({ job, record }, i) => {
      const outcome = outcomeOf(tracked[i]);
      const flaky = outcome instanceof Error ? [] : (outcome.flaky ?? []);
      if (flaky.length === 0) {
        return;
      }
      try {
        await recordFlaky({
          dir: context.controlDir,
          repo: job.repo,
          gh: context.landing.tools.gh,
          labels: context.landing.labels,
          run: { id: record.id, branch: job.branch, flaky },
        });
      } catch (error) {
        console.warn(`Couldn't record flaky tests for ${record.id}: ${String(error)}`);
      }
    }),
  );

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
  const pulls = new Map(items.map(({ job, record }) => [record.id, job.pull?.url ?? null]));
  const tracked = await runJobs({
    items,
    limit,
    signal,
    ...(context.budget === undefined ? {} : { budget: context.budget }),
    runner,
    save: context.notes.track({ save, pullOf: (runId) => pulls.get(runId) ?? null }),
    control: { dir: controlDir, since },
    slots,
    pause,
    ...(context.hasLogin === undefined ? {} : { hasLogin: context.hasLogin }),
    readRecords: () => readRunRecords({ dir: MACHINE_PATHS.runsDir }),
    pullHold: pullHoldFor({
      gh: landing.tools.gh,
      current: landing.settings.branchPrefix,
      records: landing.tools.records ?? (async () => []),
    }),
    readDiff: (record) => readDiff({ git: createHostGit(record.repo), run: record }),
  });
  await recordFlakies({ items, tracked, context });
  const order = mergeOrder({
    entries: items.map(({ job }, i) => {
      const finished = tracked[i];
      return {
        diff: finished === undefined || finished instanceof Error ? null : finished.record.diff,
        issue: job.issue?.number ?? null,
      };
    }),
    blocking: (await context.blocking?.()) ?? [],
  });
  const published = await publishReports({
    reports: order.flatMap((position) => {
      const item = items[position];
      return item === undefined ? [] : [{ job: item.job, outcome: outcomeOf(tracked[position]) }];
    }),
    ...landing,
    update: (input) => context.updater(input, signal),
    merged: (merged) =>
      tellRunningRuns({
        gh: landing.tools.gh,
        dir: controlDir,
        records: landing.tools.records ?? (async () => []),
        merged,
      }),
    ...(context.mainIsGreen === undefined
      ? {}
      : {
          mainWasGreen: ({ job }: { job: Job }) =>
            context.mainIsGreen?.(job) ?? Promise.resolve(true),
        }),
    ...(context.mainGreen === undefined
      ? {}
      : {
          mainCheck: mainCheckFor({
            records: items.flatMap(({ job }, i) => {
              const finished = tracked[i];
              return finished === undefined || finished instanceof Error
                ? []
                : [{ job, record: finished.record }];
            }),
            save,
            mainGreen: context.mainGreen,
          }),
        }),
  });
  const reports = order
    .map((position, i) => ({ position, report: published[i] }))
    .toSorted((a, b) => a.position - b.position)
    .flatMap(({ report }) => (report === undefined ? [] : [report]));
  context.landed(items.map(({ record }) => record.id));
  await Promise.all(
    tracked.map(async (finished, i) => {
      if (finished instanceof Error) {
        return;
      }
      const report = reports[i];
      const pr = report?.pr;
      const record = revertedRecord({
        record: publishedRecord({
          record: finished.record,
          pr,
          merge: report?.merge,
          mainCheck: report?.mainCheck,
        }),
        check: report?.mainCheck,
        at: new Date().toISOString(),
      });
      if (pr !== undefined) {
        await save(record);
      }
      await context.notes.finish({ record, merged: report?.merge === 'merged' });
    }),
  );
  return reports;
};
