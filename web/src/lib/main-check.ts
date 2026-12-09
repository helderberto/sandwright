import type { RunRecord } from './types';

type Check = NonNullable<RunRecord['mainCheck']>;

// What a person reads for a run's main check: "passed", or what failed and what came of it.
export const mainCheckText = ({ passed, failed, revert, held }: Check): string => {
  if (passed) {
    return 'passed';
  }
  const what = `failed ${failed ?? 'a check'}`;
  if (revert !== null) {
    return revert.startsWith('not merged: ')
      ? `${what}, not reverted: ${revert.slice('not merged: '.length)}`
      : `${what}, reverted by ${revert}`;
  }
  return held === 'person'
    ? `${what}, a person's merge: not reverted`
    : `${what}, main was red before: not reverted`;
};
