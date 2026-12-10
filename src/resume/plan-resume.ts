import { TASK_STATUS, type BatchFile, type BatchTask } from '#/batches';
import { parseRunArgs } from '#/plan';
import { RUN_STATUS, type RunRecord } from '#/shared';
import { BATCH_MAX_AGE_MS, LEFT_REASON, MAX_RESUMES } from './constants.ts';
import type { ResumePlan } from './types.ts';

type Step =
  | { readonly kind: 'continue' | 'start' | 'publish'; readonly record: RunRecord }
  | { readonly kind: 'left'; readonly runId: string; readonly reason: string }
  | { readonly kind: 'none' };

const isPending = ({ batch, now }: { batch: BatchFile; now: Date }) =>
  !batch.stopped &&
  batch.endedAt === null &&
  batch.resumedAt === null &&
  now.getTime() - Date.parse(batch.updatedAt) <= BATCH_MAX_AGE_MS;

// A watch the service starts afresh must not also come back from here: the two would race.
const isListed = ({ batch, listed }: { batch: BatchFile; listed: readonly string[] }) => {
  try {
    const argv = batch.argv[0] === 'run' ? batch.argv.slice(1) : batch.argv;
    return listed.includes(parseRunArgs({ argv, cwd: batch.cwd }).repo);
  } catch {
    return false;
  }
};

const budgetLeft = ({ batch, now }: { batch: BatchFile; now: Date }) =>
  batch.options.budgetMs === null ||
  Date.parse(batch.startedAt) + batch.options.budgetMs > now.getTime();

const left = (runId: string, reason: string): Step => ({ kind: 'left', runId, reason });

const stepFor = ({
  task,
  record,
  canRun,
}: {
  task: BatchTask;
  record: RunRecord | undefined;
  canRun: boolean;
}): Step => {
  if (task.status === TASK_STATUS.ended || task.status === TASK_STATUS.landed) {
    return { kind: 'none' };
  }
  if (record === undefined) {
    return left(task.runId, LEFT_REASON.discarded);
  }
  if (record.resolvedAt !== null) {
    return left(task.runId, LEFT_REASON.resolved);
  }
  if (record.status === RUN_STATUS.stopped) {
    return left(task.runId, LEFT_REASON.stopped);
  }
  if (task.status === TASK_STATUS.done) {
    return record.status === RUN_STATUS.done && record.prUrl === null
      ? { kind: 'publish', record }
      : { kind: 'none' };
  }
  if ((record.resume?.count ?? 0) >= MAX_RESUMES) {
    return left(task.runId, LEFT_REASON.resumedTwice);
  }
  if (!canRun) {
    return left(task.runId, LEFT_REASON.budget);
  }
  return { kind: record.startedAt === null ? 'start' : 'continue', record };
};

const recordsOf = (steps: readonly Step[], kind: 'continue' | 'start' | 'publish') =>
  steps.flatMap((step) => (step.kind === kind ? [step.record] : []));

// What resume does with each batch, its process gone, that nobody stopped and that never finished.
export const planResume = ({
  batches,
  records,
  listed,
  now,
}: {
  batches: readonly BatchFile[];
  records: readonly RunRecord[];
  // The repos the machine config lists, which the service watches afresh.
  listed: readonly string[];
  now: Date;
}): readonly ResumePlan[] =>
  batches
    .filter((batch) => isPending({ batch, now }))
    .map((batch) => {
      const canRun = budgetLeft({ batch, now });
      const steps = batch.tasks.map((task) =>
        stepFor({ task, record: records.find(({ id }) => id === task.runId), canRun }),
      );
      return {
        batch,
        gapMs: Math.max(0, now.getTime() - Date.parse(batch.updatedAt)),
        continue: recordsOf(steps, 'continue'),
        start: recordsOf(steps, 'start'),
        publish: recordsOf(steps, 'publish'),
        watch:
          batch.options.watch &&
          canRun &&
          (batch.resume?.count ?? 0) < MAX_RESUMES &&
          !isListed({ batch, listed }),
        left: steps.flatMap((step) =>
          step.kind === 'left' ? [{ runId: step.runId, reason: step.reason }] : [],
        ),
      };
    });
