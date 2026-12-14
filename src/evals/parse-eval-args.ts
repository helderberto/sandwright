import { resolve } from 'node:path';
import type { EvalOptions } from './run-eval.ts';

export type EvalArgs =
  | { readonly action: 'add'; readonly runId: string; readonly repo: string }
  | { readonly action: 'run'; readonly repo: string; readonly options: EvalOptions };

const USAGE =
  'Usage: sandwright eval add <run-id> | eval run [--only <issue...>] [--trials <n>] [--budget <usd>] [--stop-after <n>] [--repo <path>]';

const FLAGS = ['--only', '--trials', '--budget', '--stop-after', '--repo'];

const positive = ({
  flag,
  text,
  whole,
}: {
  flag: string;
  text: string | undefined;
  whole: boolean;
}) => {
  const value = Number(text);
  if (text === undefined || !(value > 0) || (whole && !Number.isInteger(value))) {
    throw new Error(
      whole ? `${flag} needs a whole number above 0` : `${flag} needs a dollar amount above 0`,
    );
  }
  return value;
};

const valueOf = ({ argv, flag }: { argv: readonly string[]; flag: string }) =>
  argv.includes(flag) ? argv[argv.indexOf(flag) + 1] : undefined;

const issueNumbers = (argv: readonly string[]) => {
  const start = argv.indexOf('--only');
  if (start === -1) {
    return [];
  }
  const numbers = argv
    .slice(start + 1)
    .filter((_, index, rest) => rest.slice(0, index + 1).every((arg) => !arg.startsWith('-')));
  return numbers.map((text) => positive({ flag: '--only', text, whole: true }));
};

export const parseEvalArgs = ({
  argv,
  cwd,
}: {
  argv: readonly string[];
  cwd: string;
}): EvalArgs => {
  const [action, ...rest] = argv;
  const unknown = rest.find((arg) => arg.startsWith('-') && !FLAGS.includes(arg));
  if (unknown !== undefined) {
    throw new Error(`Unknown eval option: ${unknown}. ${USAGE}`);
  }
  const repo = resolve(cwd, valueOf({ argv: rest, flag: '--repo' }) ?? '.');
  if (action === 'add') {
    const [runId] = rest;
    if (runId === undefined || runId.startsWith('-')) {
      throw new Error(USAGE);
    }
    return { action, runId, repo };
  }
  if (action !== 'run') {
    throw new Error(USAGE);
  }
  const has = (flag: string) => rest.includes(flag);
  return {
    action,
    repo,
    options: {
      trials: has('--trials')
        ? positive({
            flag: '--trials',
            text: valueOf({ argv: rest, flag: '--trials' }),
            whole: true,
          })
        : 3,
      budgetUsd: has('--budget')
        ? positive({
            flag: '--budget',
            text: valueOf({ argv: rest, flag: '--budget' }),
            whole: false,
          })
        : 20,
      stopAfterFailures: has('--stop-after')
        ? positive({
            flag: '--stop-after',
            text: valueOf({ argv: rest, flag: '--stop-after' }),
            whole: true,
          })
        : 3,
      only: issueNumbers(rest),
    },
  };
};
