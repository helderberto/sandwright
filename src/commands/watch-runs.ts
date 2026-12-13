import { lineageFromEnv, resumeFromEnv } from '#/actions';
import { catchingUp, findStalePulls } from '#/catch-up';
import { batchStamp } from '#/job';
import { readDefaultHead } from '#/merge';
import type { Issue } from '#/issues';
import type { Earlier, Job } from '#/shared';
import type { RunReport } from '#/summary';
import { watchIssues, type PickedPull } from '#/watch';
import { batchRecords, readBase } from './batch-records.ts';
import { liveIssues } from './live-issues.ts';
import { markMachineExhausted } from './machine-exhausted.ts';
import { machineStop } from './machine-stop.ts';
import { planJobs } from './plan-jobs.ts';
import { succeeded } from './report-reason.ts';
import { restartAfterCatchUp } from './restart-after-catch-up.ts';
import { runItems, type RunContext } from './run-items.ts';
import type { WatchInput } from './types.ts';

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Plans one job, records it in the watch batch, and runs it.
const runOne = async ({
  label,
  plan,
  watched,
  watch,
  context,
}: {
  label: string;
  plan: (stamp: string) => Promise<readonly Job[]>;
  // Started for a ready issue, not to catch a pull request up.
  watched: boolean;
  watch: WatchInput;
  context: RunContext;
}): Promise<RunReport> => {
  const now = new Date();
  const [job] = await plan(batchStamp(now));
  if (job === undefined) {
    throw new Error(`No job for ${label}`);
  }
  const run = { batchId: watch.batchId, pid: process.pid, now: now.toISOString() };
  const [item] = batchRecords({
    jobs: [job],
    run: {
      ...run,
      base: await readBase(context.landing.tools.git),
      merge: context.landing.merge,
      budget: watch.budget,
      watch: watched,
      lineage: lineageFromEnv(process.env),
      resume: resumeFromEnv(process.env),
    },
  });
  if (item === undefined) {
    throw new Error(`No record for ${label}`);
  }
  const { record } = item;
  await context.save(record);
  watch.log(`start  ${job.branch}  id: ${record.id}  log: ${job.logPath}`);
  const [report] = await runItems({ items: [{ job, record }], limit: 1, since: run.now, context });
  if (report === undefined) {
    throw new Error(`No report for ${label}`);
  }
  return report;
};

const planFor = ({ watch, context }: { watch: WatchInput; context: RunContext }) => ({
  plan: watch.plan,
  paths: watch.paths,
  ...context.landing.tools,
});

// A retry gets its own branch, even within the minute of the first try.
// A restart starts from the default branch, whatever a run kept, with what the closed pull request did.
const runIssue = ({
  pick,
  restart,
  watch,
  context,
}: {
  pick: { issue: Pick<Issue, 'number'>; retry: boolean };
  restart?: Earlier;
  watch: WatchInput;
  context: RunContext;
}) =>
  runOne({
    label: `#${pick.issue.number}`,
    plan: async (stamp) =>
      (
        await planJobs({
          issues: [pick.issue.number],
          stamp: `${stamp}${pick.retry ? '-retry' : restart === undefined ? '' : '-restart'}`,
          fresh: restart !== undefined,
          ...planFor({ watch, context }),
        })
      ).map((job) => (restart === undefined ? job : { ...job, earlier: restart })),
    watched: true,
    watch,
    context,
  });

// Does what run --pr does on the pull request, and names what kept it behind if it ends short.
const runPull = ({
  pick,
  watch,
  context,
}: {
  pick: PickedPull;
  watch: WatchInput;
  context: RunContext;
}) =>
  runOne({
    label: `PR #${pick.stale.pull}`,
    plan: (stamp) =>
      planJobs({
        issues: null,
        pulls: [pick.stale.pull],
        stamp: `${stamp}${pick.retry ? '-retry' : ''}`,
        ...planFor({ watch, context }),
      }),
    watched: false,
    watch,
    context: { ...context, runner: catchingUp({ runner: context.runner, stale: [pick.stale] }) },
  });

// One ongoing batch: each ready issue runs as it's found, until the signal or the budget aborts.
export const watchRuns = async ({
  watch,
  context,
}: {
  watch: WatchInput;
  context: RunContext;
}): Promise<readonly RunReport[]> => {
  const results = await watchIssues({
    gh: context.landing.tools.gh,
    labels: watch.plan.labels,
    start: (pick) =>
      runIssue({ pick, watch, context }).catch((error: unknown) => {
        watch.warn(`Couldn't run #${pick.issue.number}: ${message(error)}`);
        throw error;
      }),
    succeeded,
    machineStop,
    catchUp: {
      head: () => readDefaultHead(context.landing.tools.git),
      stale: () =>
        findStalePulls({
          ...context.landing.tools,
          current: watch.plan.settings.branchPrefix,
          records: context.landing.tools.records ?? (async () => []),
        }),
      start: async (pick) => {
        const restart = () =>
          restartAfterCatchUp({
            pick,
            context,
            warn: watch.warn,
            run: ({ issue, earlier }) =>
              runIssue({
                pick: { issue: { number: issue }, retry: false },
                restart: earlier,
                watch,
                context,
              }),
          });
        const report = await runPull({ pick, watch, context }).catch(async (error: unknown) => {
          watch.warn(`Couldn't catch up PR #${pick.stale.pull}: ${message(error)}`);
          await restart();
          throw error;
        });
        if (!succeeded(report)) {
          await restart();
        }
        return report;
      },
    },
    limit: watch.plan.parallel,
    pollMs: watch.pollMs,
    dailyBudgetMs: watch.dailyBudgetMs,
    signal:
      context.budget === undefined
        ? context.signal
        : AbortSignal.any([context.signal, context.budget]),
    warn: watch.warn,
    ...(watch.sleep === undefined ? {} : { sleep: watch.sleep }),
    ...(watch.onNextCheck === undefined ? {} : { onNextCheck: watch.onNextCheck }),
    ...(watch.onQueue === undefined ? {} : { onQueue: watch.onQueue }),
    ...(watch.onCheck === undefined ? {} : { onCheck: watch.onCheck }),
    ...(watch.paused === undefined ? {} : { paused: watch.paused }),
    ...(watch.machineReady === undefined ? {} : { machineReady: watch.machineReady }),
    onMachineStall: async ({ issue }) => {
      const paused = (await watch.onMachineStall?.()) ?? false;
      if (!paused && issue !== null) {
        await markMachineExhausted({
          records: context.landing.tools.records ?? (async () => []),
          save: context.save,
          repo: watch.plan.repo,
          issue,
        });
      }
    },
    liveElsewhere: () =>
      liveIssues({
        records: context.landing.tools.records ?? (async () => []),
        repo: watch.plan.repo,
        batchId: watch.batchId,
      }),
  });
  return results.filter((result): result is RunReport => !(result instanceof Error));
};
