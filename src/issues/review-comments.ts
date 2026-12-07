import type { Exec } from '#/exec';
import { THREADS_QUERY, TRUSTED_ASSOCIATIONS } from './constants.ts';
import type { ReviewComment } from './types.ts';

interface RawComment {
  readonly author: { readonly login: string } | null;
  readonly authorAssociation: string;
  readonly body: string;
}

interface RawThread {
  readonly isResolved: boolean;
  readonly path: string;
  readonly line: number | null;
  readonly comments: { readonly nodes: readonly RawComment[] };
}

export interface RawReview extends RawComment {
  readonly state: string;
}

const toComment = ({ raw, where }: { raw: RawComment; where: string | null }): ReviewComment => ({
  author: raw.author?.login ?? 'ghost',
  trusted: TRUSTED_ASSOCIATIONS.includes(raw.authorAssociation),
  where,
  body: raw.body,
});

export const fetchUnresolvedThreads = async ({
  gh,
  number,
}: {
  gh: Exec;
  number: number;
}): Promise<readonly ReviewComment[]> => {
  const response = JSON.parse(
    await gh([
      'api',
      'graphql',
      '-F',
      'owner={owner}',
      '-F',
      'repo={repo}',
      '-F',
      `number=${number}`,
      '-f',
      `query=${THREADS_QUERY}`,
    ]),
  );
  const threads: readonly RawThread[] = response.data.repository.pullRequest.reviewThreads.nodes;
  return threads
    .filter(({ isResolved }) => !isResolved)
    .flatMap((thread) =>
      thread.comments.nodes.map((raw) =>
        toComment({
          raw,
          where: thread.line === null ? thread.path : `${thread.path}:${thread.line}`,
        }),
      ),
    );
};

// A reviewer's latest review stands: a later approval settles an earlier request for changes.
export const changeRequests = (reviews: readonly RawReview[]): readonly ReviewComment[] => {
  const latest = new Map(reviews.map((review) => [review.author?.login, review]));
  return [...latest.values()]
    .filter(({ state, body }) => state === 'CHANGES_REQUESTED' && body.trim() !== '')
    .map((raw) => toComment({ raw, where: null }));
};
