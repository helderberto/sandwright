import type { Exec } from '#/exec';
import { ACTIONS_JOB, FAILED_CONCLUSIONS, LOG_TAIL_LINES } from './constants.ts';
import { rerunUnstarted } from './rerun-unstarted.ts';
import type { FailingCheck } from './types.ts';

// GitHub's statusCheckRollup mixes check runs, from Actions or apps, with commit statuses.
export interface RawCheck {
  readonly __typename: string;
  readonly name?: string;
  readonly conclusion?: string;
  readonly detailsUrl?: string;
  readonly context?: string;
  readonly state?: string;
  readonly targetUrl?: string;
}

export const isFailed = (check: RawCheck) =>
  FAILED_CONCLUSIONS.includes(check.conclusion ?? check.state ?? '');

export const checkName = (check: RawCheck) => check.name ?? check.context ?? 'check';

const tailOf = (text: string) => text.trimEnd().split('\n').slice(-LOG_TAIL_LINES).join('\n');

const logTail = async ({ gh, url }: { gh: Exec; url: string }) => {
  const job = url.match(ACTIONS_JOB)?.[1];
  const fallback = `No log: see ${url}`;
  if (job === undefined) {
    return fallback;
  }
  return gh(['run', 'view', '--job', job, '--log-failed']).then(tailOf, () => fallback);
};

const stillFailing = async ({ gh, rollup }: { gh: Exec; rollup: readonly RawCheck[] }) => {
  const failed = rollup.filter(isFailed);
  const rerun = await Promise.all(failed.map((check) => rerunUnstarted({ gh, check })));
  return failed.filter((_, i) => !rerun[i]);
};

export const fetchFailingChecks = async ({
  gh,
  rollup,
}: {
  gh: Exec;
  rollup: readonly RawCheck[];
}): Promise<readonly FailingCheck[]> =>
  Promise.all(
    (await stillFailing({ gh, rollup })).map(async (check) => ({
      name: checkName(check),
      tail: await logTail({ gh, url: check.detailsUrl ?? check.targetUrl ?? '' }),
    })),
  );
