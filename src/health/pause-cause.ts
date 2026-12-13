import type { CheckResult } from '#/doctor';
import type { PauseCause, Streak } from './types.ts';

const BASE_FAILS = /fails on the base branch/i;

export const causeOfStreak = ({ cause }: Streak): PauseCause =>
  BASE_FAILS.test(cause) ? { kind: 'base' } : { kind: 'manual' };

export const failingCheck = (results: readonly CheckResult[]) =>
  results.find(({ status }) => status === 'fail') ?? null;

// Whether the cause is gone, asked of the same check that found it. A cause with nothing to
// check, and a check that can't run, both read as not gone.
export const causeCleared = async ({
  cause,
  doctor,
  baseCleared,
}: {
  cause: PauseCause;
  doctor?: (() => Promise<readonly CheckResult[]>) | undefined;
  baseCleared?: (() => Promise<boolean>) | undefined;
}): Promise<boolean> => {
  try {
    if (cause.kind === 'machine') {
      const results = await doctor?.();
      return (
        results !== undefined &&
        !results.some(({ id, status }) => id === cause.check && status === 'fail')
      );
    }
    return cause.kind === 'base' && ((await baseCleared?.()) ?? false);
  } catch {
    return false;
  }
};

export const clearedReason = (cause: PauseCause) =>
  cause.kind === 'machine'
    ? `The doctor check \`${cause.check}\` passes again, so sandwright resumed the watch and closed this issue.`
    : 'CI on the base branch is green again, so sandwright resumed the watch and closed this issue.';
