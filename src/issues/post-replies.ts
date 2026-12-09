import type { Exec } from '#/exec';
import { createRedact, type PostedReview, type Reply } from '#/shared';
import { AUTHOR_MARKER } from './constants.ts';
import { resolveThreads } from './resolve-threads.ts';

// Posts the author's answers in the threads of the previous review's comments, and resolves the
// threads it fixed. A reply to a finding with no thread of its own is dropped.
export const postReplies = async ({
  gh,
  previous,
  replies,
  secrets,
}: {
  gh: Exec;
  previous: PostedReview;
  replies: readonly Reply[];
  secrets: readonly string[];
}) => {
  const mask = createRedact(secrets);
  const answered = replies.flatMap((reply) => {
    const id = previous.comments[reply.finding - 1];
    return typeof id === 'number' ? [{ id, reply }] : [];
  });
  await Promise.all(
    answered.map(({ id, reply }) =>
      gh([
        'api',
        '--method',
        'POST',
        `repos/{owner}/{repo}/pulls/${previous.pull.number}/comments/${id}/replies`,
        '-f',
        `body=${AUTHOR_MARKER} ${reply.fixed ? 'Fixed.' : mask(reply.text)}`,
      ]),
    ),
  );
  const fixed = answered.filter(({ reply }) => reply.fixed).map(({ id }) => id);
  if (fixed.length > 0) {
    await resolveThreads({ gh, number: previous.pull.number, commentIds: fixed });
  }
};
