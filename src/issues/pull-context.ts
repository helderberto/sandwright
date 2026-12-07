import type { Exec } from '#/exec';
import type { PullRef } from '#/shared';
import { CONTEXT_FIELDS } from './constants.ts';
import { fetchFailingChecks, type RawCheck } from './failing-checks.ts';
import { changeRequests, fetchUnresolvedThreads, type RawReview } from './review-comments.ts';
import type { FileChange, PullContext } from './types.ts';

interface RawContext {
  readonly baseRefName: string;
  readonly mergeable: string;
  readonly commits: readonly { readonly oid: string; readonly messageHeadline: string }[];
  readonly files: readonly FileChange[];
  readonly statusCheckRollup: readonly RawCheck[] | null;
  readonly reviews: readonly RawReview[];
}

const SHORT_SHA = 7;

export const fetchPullContext = async ({
  gh,
  pull,
}: {
  gh: Exec;
  pull: Pick<PullRef, 'number' | 'branch'>;
}): Promise<PullContext> => {
  const raw: RawContext = JSON.parse(
    await gh(['pr', 'view', String(pull.number), '--json', CONTEXT_FIELDS]),
  );
  const [failingChecks, threads] = await Promise.all([
    fetchFailingChecks({ gh, rollup: raw.statusCheckRollup ?? [] }),
    fetchUnresolvedThreads({ gh, number: pull.number }),
  ]);
  return {
    number: pull.number,
    branch: pull.branch,
    base: raw.baseRefName,
    conflicting: raw.mergeable === 'CONFLICTING',
    commits: raw.commits.map(
      ({ oid, messageHeadline }) => `${oid.slice(0, SHORT_SHA)} ${messageHeadline}`,
    ),
    files: raw.files.map(({ path, additions, deletions }) => ({ path, additions, deletions })),
    failingChecks,
    comments: [...changeRequests(raw.reviews), ...threads],
  };
};
