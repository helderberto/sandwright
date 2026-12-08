import type { Exec } from '#/exec';
import { createSandcastlePreflight } from '#/runners';
import { passesPreflight, type PreflightBatch } from './preflight.ts';

interface PreflightRun {
  readonly secrets: Readonly<Record<string, string>>;
  readonly git: Exec;
  readonly signal: AbortSignal;
}

// Starts the budget's clock: the preflight and every run share it.
export const budgetSignal = ({
  signal,
  budgetMs,
}: {
  signal: AbortSignal;
  budgetMs: number | null;
}) => (budgetMs === null ? signal : AbortSignal.any([signal, AbortSignal.timeout(budgetMs)]));

// Its branch only held the base branch, so it goes once the checks end.
export const preflightBatch = ({ batch, run }: { batch: PreflightBatch; run: PreflightRun }) => {
  const preflight = createSandcastlePreflight(run.secrets);
  return passesPreflight({
    batch,
    check: (job) =>
      preflight(job, run.signal).finally(() =>
        run.git(['branch', '-D', job.branch]).catch(() => ''),
      ),
    log: console.log,
  });
};
