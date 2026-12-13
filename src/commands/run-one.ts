import { lineageFromEnv, resumeFromEnv } from '#/actions';
import { batchStamp } from '#/job';
import type { Job } from '#/shared';
import type { RunReport } from '#/summary';
import { batchRecords, readBase } from './batch-records.ts';
import { runItems, type RunContext } from './run-items.ts';
import type { WatchInput } from './types.ts';

// Plans one job, records it in the watch batch, and runs it.
export const runOne = async ({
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
