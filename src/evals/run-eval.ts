import { formatCost } from '#/shared';
import type { CaseScore, EvalCase, EvalOutcome, EvalResult } from './types.ts';

export interface EvalOptions {
  readonly trials: number;
  readonly budgetUsd: number;
  // The eval stops once this many trials failed their checks.
  readonly stopAfterFailures: number;
  // Issue numbers to replay. Empty: every case.
  readonly only: readonly number[];
}

export type Replay = (input: { case: EvalCase; trial: number }) => Promise<EvalOutcome>;

interface Tally {
  readonly scores: readonly CaseScore[];
  readonly spent: number;
  readonly failures: number;
  // A trial reported no cost, so the budget can't be told from what was spent.
  readonly unpriced: boolean;
  readonly stopped: string | null;
}

const stopReason = ({ tally, options }: { tally: Tally; options: EvalOptions }) => {
  if (tally.unpriced) {
    return `The agent reported no cost, so the budget of ${formatCost(options.budgetUsd)} cannot be kept.`;
  }
  if (tally.spent >= options.budgetUsd) {
    return `Budget of ${formatCost(options.budgetUsd)} spent.`;
  }
  return tally.failures >= options.stopAfterFailures ? `${tally.failures} trials failed.` : null;
};

const replayTrials = async ({
  frozen,
  options,
  replay,
  tally,
  trials,
}: {
  frozen: EvalCase;
  options: EvalOptions;
  replay: Replay;
  tally: Tally;
  trials: readonly EvalOutcome[];
}): Promise<{ tally: Tally; trials: readonly EvalOutcome[] }> => {
  if (trials.length >= options.trials) {
    return { tally, trials };
  }
  const stopped = stopReason({ tally, options });
  if (stopped !== null) {
    return { tally: { ...tally, stopped }, trials };
  }
  const outcome = await replay({ case: frozen, trial: trials.length + 1 });
  return replayTrials({
    frozen,
    options,
    replay,
    trials: [...trials, outcome],
    tally: {
      ...tally,
      spent: tally.spent + (outcome.costUsd ?? 0),
      unpriced: tally.unpriced || outcome.costUsd === null,
      failures: tally.failures + (outcome.checksPassed ? 0 : 1),
    },
  });
};

const replayCases = async ({
  cases,
  options,
  replay,
  tally,
}: {
  cases: readonly EvalCase[];
  options: EvalOptions;
  replay: Replay;
  tally: Tally;
}): Promise<Tally> => {
  const [frozen, ...rest] = cases;
  if (frozen === undefined) {
    return tally;
  }
  const done = await replayTrials({ frozen, options, replay, tally, trials: [] });
  const scores =
    done.trials.length === 0
      ? tally.scores
      : [...tally.scores, { issue: frozen.issue.number, trials: done.trials }];
  const next = { ...done.tally, scores };
  return next.stopped === null ? replayCases({ cases: rest, options, replay, tally: next }) : next;
};

export const runEval = async ({
  cases,
  options,
  replay,
  version = 'unknown',
  now = () => new Date(),
}: {
  cases: readonly EvalCase[];
  options: EvalOptions;
  replay: Replay;
  version?: string;
  now?: () => Date;
}): Promise<EvalResult> => {
  const chosen = cases.filter(
    ({ issue }) => options.only.length === 0 || options.only.includes(issue.number),
  );
  const tally = await replayCases({
    cases: chosen,
    options,
    replay,
    tally: { scores: [], spent: 0, failures: 0, unpriced: false, stopped: null },
  });
  return { version, at: now().toISOString(), stopped: tally.stopped, cases: tally.scores };
};
