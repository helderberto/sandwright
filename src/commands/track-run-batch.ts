import { newBatch, trackBatch } from '#/batches';
import type { RunPlan, RunResume } from '#/shared';

// Starts the file that lets sandwright resume this batch, and returns what keeps it in step.
export const trackRunBatch = ({
  dir,
  batch,
}: {
  dir: string;
  batch: {
    id: string;
    argv: readonly string[];
    plan: Pick<RunPlan, 'parallel' | 'merge' | 'budgetMs'>;
    watch: boolean;
    runIds: readonly string[];
    resume: RunResume | null;
    now: string;
  };
}) =>
  trackBatch({
    dir,
    batch: newBatch({
      id: batch.id,
      pid: process.pid,
      cwd: process.cwd(),
      argv: ['run', ...batch.argv],
      options: {
        parallel: batch.plan.parallel,
        merge: batch.plan.merge,
        budgetMs: batch.plan.budgetMs,
        watch: batch.watch,
      },
      runIds: batch.runIds,
      resume: batch.resume,
      now: batch.now,
    }),
    warn: console.warn,
  });
