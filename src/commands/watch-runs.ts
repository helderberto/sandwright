import { lineageFromEnv, resumeFromEnv } from '#/actions';
import { batchStamp } from '#/job';
import type { RunBudget, RunPlan, SetupPaths } from '#/shared';
import type { RunReport } from '#/summary';
import { watchIssues, type PickedIssue, type Sleep } from '#/watch';
import { batchRecords, readBase } from './batch-records.ts';
import { planJobs } from './plan-jobs.ts';
import { runItems, type RunContext } from './run-items.ts';

interface WatchInput {
  readonly plan: RunPlan;
  readonly paths: SetupPaths;
  readonly batchId: string;
  readonly pollMs: number;
  readonly dailyBudgetMs: number | null;
  readonly budget: RunBudget | null;
  readonly log: (message: string) => void;
  readonly warn: (message: string) => void;
  readonly sleep?: Sleep;
  readonly onNextCheck?: (at: string) => void;
}

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Done, and published and merged where that was asked for.
const succeeded = ({ outcome, pr, merge }: RunReport) =>
  !(outcome instanceof Error) &&
  outcome.completed &&
  !(pr instanceof Error) &&
  !(merge instanceof Error);

const runIssue = async ({
  pick,
  watch,
  context,
}: {
  pick: PickedIssue;
  watch: WatchInput;
  context: RunContext;
}): Promise<RunReport> => {
  const now = new Date();
  // A retry gets its own branch, even within the minute of the first try.
  const stamp = `${batchStamp(now)}${pick.retry ? '-retry' : ''}`;
  const { plan, paths } = watch;
  const [job] = await planJobs({
    issues: [pick.issue.number],
    plan,
    stamp,
    paths,
    gh: context.landing.tools.gh,
    git: context.landing.tools.git,
  });
  if (job === undefined) {
    throw new Error(`No job for #${pick.issue.number}`);
  }
  const run = { batchId: watch.batchId, pid: process.pid, now: now.toISOString() };
  const [item] = batchRecords({
    jobs: [job],
    run: {
      ...run,
      base: await readBase(context.landing.tools.git),
      merge: context.landing.merge,
      budget: watch.budget,
      watch: true,
      lineage: lineageFromEnv(process.env),
      resume: resumeFromEnv(process.env),
    },
  });
  if (item === undefined) {
    throw new Error(`No record for #${pick.issue.number}`);
  }
  const { record } = item;
  await context.save(record);
  watch.log(`start  ${job.branch}  id: ${record.id}  log: ${job.logPath}`);
  const [report] = await runItems({ items: [{ job, record }], limit: 1, since: run.now, context });
  if (report === undefined) {
    throw new Error(`No report for #${pick.issue.number}`);
  }
  return report;
};

// One ongoing batch: each ready issue runs as it's found, until the signal aborts.
export const watchRuns = async ({
  watch,
  context,
}: {
  watch: WatchInput;
  context: RunContext;
}): Promise<readonly RunReport[]> => {
  const results = await watchIssues({
    gh: context.landing.tools.gh,
    start: (pick) =>
      runIssue({ pick, watch, context }).catch((error: unknown) => {
        watch.warn(`Couldn't run #${pick.issue.number}: ${message(error)}`);
        throw error;
      }),
    succeeded,
    limit: watch.plan.parallel,
    pollMs: watch.pollMs,
    dailyBudgetMs: watch.dailyBudgetMs,
    signal: context.signal,
    warn: watch.warn,
    ...(watch.sleep === undefined ? {} : { sleep: watch.sleep }),
    ...(watch.onNextCheck === undefined ? {} : { onNextCheck: watch.onNextCheck }),
  });
  return results.filter((result): result is RunReport => !(result instanceof Error));
};
