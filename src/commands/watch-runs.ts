import { join } from 'node:path';
import { catchingUp, findStalePulls } from '#/catch-up';
import type { Chore } from '#/chores';
import { buildJob } from '#/job';
import { readDefaultHead } from '#/merge';
import type { Issue } from '#/issues';
import { type Earlier, errorMessage } from '#/shared';
import type { RunReport } from '#/summary';
import { watchIssues, type PickedPull } from '#/watch';
import { dueChoresFor } from './due-chores-for.ts';
import { runOne } from './run-one.ts';
import { liveIssues } from './live-issues.ts';
import { machineStall } from './machine-stall.ts';
import { machineStop } from './machine-stop.ts';
import { planJobs } from './plan-jobs.ts';
import { succeeded } from './report-reason.ts';
import { restartAfterCatchUp } from './restart-after-catch-up.ts';
import type { RunContext } from './run-items.ts';
import type { WatchInput } from './types.ts';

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

// A scheduled brief runs like any brief, on a branch named for it, and ends as a labelled pull request.
const runChore = ({
  chore,
  watch,
  context,
}: {
  chore: Chore;
  watch: WatchInput;
  context: RunContext;
}) =>
  runOne({
    label: chore.brief,
    plan: async (stamp) => [
      buildJob({
        plan: watch.plan,
        brief: join(watch.plan.repo, chore.brief),
        stamp,
        paths: watch.paths,
        chore: true,
      }),
    ],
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
        watch.warn(`Couldn't run #${pick.issue.number}: ${errorMessage(error)}`);
        throw error;
      }),
    succeeded,
    machineStop,
    chores: {
      due: (attempts) =>
        dueChoresFor({
          attempts,
          branchPrefix: watch.plan.settings.branchPrefix,
          chores: watch.chores ?? [],
          repo: watch.plan.repo,
          label: watch.plan.labels.chore,
          tools: {
            gh: context.landing.tools.gh,
            records: context.landing.tools.records ?? (async () => []),
          },
          now: new Date(),
        }),
      start: (chore) =>
        runChore({ chore, watch, context }).catch((error: unknown) => {
          watch.warn(`Couldn't run the chore ${chore.brief}: ${errorMessage(error)}`);
          throw error;
        }),
    },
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
          watch.warn(`Couldn't catch up PR #${pick.stale.pull}: ${errorMessage(error)}`);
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
    lessons: watch.learn,
    ...(watch.paused === undefined ? {} : { paused: watch.paused }),
    ...(watch.machineReady === undefined ? {} : { machineReady: watch.machineReady }),
    onMachineStall: machineStall({
      raise: watch.onMachineStall,
      mark: {
        records: context.landing.tools.records ?? (async () => []),
        save: context.save,
        repo: watch.plan.repo,
      },
    }),
    liveElsewhere: () =>
      liveIssues({
        records: context.landing.tools.records ?? (async () => []),
        repo: watch.plan.repo,
        batchId: watch.batchId,
      }),
  });
  return results.filter((result): result is RunReport => !(result instanceof Error));
};
