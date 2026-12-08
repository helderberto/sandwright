import type { Exec } from '#/exec';
import { createSandcastlePreflight } from '#/runners';
import { passesPreflight, type PreflightBatch } from './preflight.ts';

interface PreflightRun {
  readonly secrets: Readonly<Record<string, string>>;
  readonly git: Exec;
  readonly signal: AbortSignal;
}

// Starts the budget's clock: the preflight and every run share it.
// Runs get the budget apart, so a queued one ends as not started.
export const budgetClock = ({
  signal,
  budgetMs,
}: {
  signal: AbortSignal;
  budgetMs: number | null;
}) => {
  if (budgetMs === null) {
    return { signal, runs: { signal } };
  }
  const budget = AbortSignal.timeout(budgetMs);
  return { signal: AbortSignal.any([signal, budget]), runs: { signal, budget } };
};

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
