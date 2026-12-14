import { formatCost } from '#/shared';
import type { CaseScore, EvalOutcome, EvalResult } from './types.ts';

const known = (values: readonly (number | null)[]) =>
  values.filter((value): value is number => value !== null);

const average = (values: readonly (number | null)[]) => {
  const present = known(values);
  return present.length === 0 ? null : present.reduce((a, b) => a + b, 0) / present.length;
};

const duration = (ms: number | null) => {
  if (ms === null) {
    return 'n/a';
  }
  const seconds = Math.round(ms / 1000);
  return seconds < 60
    ? `${seconds}s`
    : `${Math.floor(seconds / 60)}m${String(seconds % 60).padStart(2, '0')}s`;
};

const count = (trials: readonly EvalOutcome[], test: (outcome: EvalOutcome) => boolean) =>
  `${trials.filter(test).length}/${trials.length}`;

const columns = (trials: readonly EvalOutcome[]) => {
  const cost = average(trials.map(({ costUsd }) => costUsd));
  return [
    ['checks', count(trials, ({ checksPassed }) => checksPassed)],
    ['approved', count(trials, ({ verdict }) => verdict === 'approve')],
    ['rework', average(trials.map(({ reworkPasses }) => reworkPasses))?.toFixed(1) ?? 'n/a'],
    ['cost', cost === null ? 'n/a' : formatCost(cost)],
    ['time', duration(average(trials.map(({ durationMs }) => durationMs)))],
  ] as const;
};

const caseLine = ({ score, before }: { score: CaseScore; before: CaseScore | undefined }) => {
  const was = before === undefined ? null : columns(before.trials);
  const cells = columns(score.trials).map(
    ([name, value], index) => `${name} ${value}${was === null ? '' : ` (was ${was[index]?.[1]})`}`,
  );
  return [`#${score.issue}`, ...cells].join('  ');
};

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`;

// One header line, one line per issue scored, and why the eval stopped early, if it did.
export const formatResult = ({
  current,
  baseline,
}: {
  current: EvalResult;
  baseline: EvalResult | null;
}): readonly string[] => {
  const trials = current.cases.reduce((total, { trials: each }) => total + each.length, 0);
  const against =
    baseline === null ? 'No earlier result to compare with.' : `Compared with ${baseline.version}.`;
  return [
    `sandwright ${current.version}, ${plural(trials, 'trial')} over ${plural(current.cases.length, 'issue')}. ${against}`,
    ...current.cases.map((score) =>
      caseLine({ score, before: baseline?.cases.find(({ issue }) => issue === score.issue) }),
    ),
    ...(current.stopped === null ? [] : [`Stopped early: ${current.stopped}`]),
  ];
};
