import type { Exec } from '#/exec';
import type { BaseChecks } from '#/issues';
import { createJobPreflight } from '#/runners';
import { withSlot, type Slots } from '#/slots';
import { baseCiResult, CI_MAX_WAIT_MS } from './base-ci-result.ts';
import { passesPreflight, type PreflightBatch, type PreflightResult } from './preflight.ts';
import type { PreflightKey } from './shared-preflight.ts';
import { withRunEnv } from './with-run-env.ts';

interface PreflightRun {
  readonly secrets: Readonly<Record<string, string>>;
  readonly git: Exec;
  readonly signal: AbortSignal;
  // The machine's check slots: the preflight counts against the cap.
  readonly slots: Slots;
  // The CI result of a base commit, read on the host.
  readonly ci: (sha: string) => Promise<BaseChecks>;
  readonly pollMs?: number;
  readonly maxWaitMs?: number;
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

// Green or red CI settles the preflight without running the checks, and a stop ends it.
// No CI, or none readable, leaves it to the local checks.
const fromCi = async ({
  run,
  sha,
}: {
  run: PreflightRun;
  sha: string;
}): Promise<PreflightResult | null> => {
  const result = await baseCiResult({
    ci: run.ci,
    sha,
    signal: run.signal,
    pollMs: run.pollMs,
    maxWaitMs: run.maxWaitMs,
  });
  if (result.state === 'aborted') {
    return { passed: false, aborted: true };
  }
  if (result.state === 'timed-out') {
    console.log(
      `preflight  CI is still pending on ${sha.slice(0, 8)} after ${CI_MAX_WAIT_MS / 60_000} minutes, so the checks run here`,
    );
    return null;
  }
  if (result.state === 'green') {
    console.log(`preflight  CI is green on ${sha.slice(0, 8)}, so the checks are not run`);
    return { passed: true };
  }
  if (result.state !== 'red') {
    return null;
  }
  const name = result.failing[0] ?? 'CI';
  const hint = 'Pass --skip-preflight, or list the check in preflight.ignoreChecks, to go on.';
  const failure = {
    command: name,
    output: `CI check ${name} failed on ${sha.slice(0, 8)}. ${hint}`,
  };
  console.log(
    `\`${name}\` failed in CI on the base branch, so no run started.\n${result.url}\nFix it on the base branch. ${hint}`,
  );
  return { passed: false, failure, logPath: result.url };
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
  const local = () =>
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
    return local();
  }
  const checking = async () => (await fromCi({ run, sha })) ?? local();
  return run.share({ key: { repo: first.repo, sha, checks: first.checks }, run: checking });
};
