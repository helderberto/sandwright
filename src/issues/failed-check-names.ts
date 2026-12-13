import type { Exec } from '#/exec';
import { checkName, isFailed, type RawCheck } from './failing-checks.ts';

// The checks that failed on the pull request's latest commit, without their logs.
export const fetchFailedCheckNames = async ({
  gh,
  number,
}: {
  gh: Exec;
  number: number;
}): Promise<readonly string[]> => {
  const raw: { readonly statusCheckRollup: readonly RawCheck[] | null } = JSON.parse(
    await gh(['pr', 'view', String(number), '--json', 'statusCheckRollup']),
  );
  return (raw.statusCheckRollup ?? []).filter(isFailed).map(checkName);
};
