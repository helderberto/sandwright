import type { Exec } from '#/exec';
import { FAILED_CONCLUSIONS } from './constants.ts';
import type { RawCheck } from './failing-checks.ts';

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
  return (raw.statusCheckRollup ?? [])
    .filter((check) => FAILED_CONCLUSIONS.includes(check.conclusion ?? check.state ?? ''))
    .map((check) => check.name ?? check.context ?? 'check');
};
