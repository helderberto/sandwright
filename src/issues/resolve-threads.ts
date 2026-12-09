import type { Exec } from '#/exec';
import { RESOLVE_THREAD_MUTATION, THREAD_IDS_QUERY } from './constants.ts';

interface Thread {
  readonly id: string;
  readonly comments: { readonly nodes: readonly { readonly databaseId: number }[] };
}

// Resolves the review threads that start with one of the comments, once the author fixed them.
export const resolveThreads = async ({
  gh,
  number,
  commentIds,
}: {
  gh: Exec;
  number: number;
  commentIds: readonly number[];
}) => {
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
      `query=${THREAD_IDS_QUERY}`,
    ]),
  );
  const threads: readonly Thread[] = response.data.repository.pullRequest.reviewThreads.nodes;
  const ids = threads
    .filter(({ comments }) => commentIds.includes(comments.nodes[0]?.databaseId ?? -1))
    .map(({ id }) => id);
  await Promise.all(
    ids.map((id) =>
      gh(['api', 'graphql', '-f', `query=${RESOLVE_THREAD_MUTATION}`, '-f', `id=${id}`]),
    ),
  );
};
