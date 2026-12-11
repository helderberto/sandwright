import type { Exec } from '#/exec';
import { createJobPreflight } from '#/runners';
import { withSlot, type Slots } from '#/slots';
import { passesPreflight, type PreflightBatch, type PreflightResult } from './preflight.ts';
import type { PreflightKey } from './shared-preflight.ts';
import { withRunEnv } from './with-run-env.ts';

interface PreflightRun {
  readonly secrets: Readonly<Record<string, string>>;
  readonly git: Exec;
  readonly signal: AbortSignal;
  // The machine's check slots: the preflight counts against the cap.
  readonly slots: Slots;
  // Reuses the result of the same repo, base sha and checks, or waits for the one in flight.
  readonly share: (input: {
    key: PreflightKey;
    run: () => Promise<PreflightResult>;
  }) => Promise<PreflightResult>;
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

const baseSha = (git: Exec) => git(['rev-parse', 'HEAD']).then((sha) => sha.trim());

// Its branch only held the base branch, so it goes once the checks end.
// The checks run in a check slot, with its env, like a run's. Without the sha, nothing is shared.
export const preflightBatch = async ({
  batch,
  run,
}: {
  batch: PreflightBatch;
  run: PreflightRun;
}): Promise<PreflightResult> => {
  const preflight = createJobPreflight(run.secrets);
  const [first] = batch.jobs;
  const sha = await baseSha(run.git).catch(() => null);
  const checking = () =>
    passesPreflight({
      batch,
      check: (job) =>
        withSlot(
          { slots: run.slots, holder: { pid: process.pid, runId: job.branch }, signal: run.signal },
          (slot) =>
            preflight(withRunEnv({ job, runId: job.branch, slot }), run.signal).finally(() =>
              run.git(['branch', '-D', job.branch]).catch(() => ''),
            ),
        ),
      log: console.log,
    });
  if (first === undefined || sha === null || batch.skip) {
    return checking();
  }
  return run.share({ key: { repo: first.repo, sha, checks: first.checks }, run: checking });
};
