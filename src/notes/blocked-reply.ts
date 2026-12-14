import type { Exec } from '#/exec';
import { RUN_ID_PATTERN } from '#/run-state';
import { BLOCKED_MARKER_PATTERN, OWN_MARKER, PLAN_PATTERN } from './constants.ts';
import { canWrite, lastAsked, readComments } from './issue-comments.ts';
import type { BlockedReply, IssueComment } from './types.ts';

const firstWriter = async ({
  gh,
  replies,
}: {
  gh: Exec;
  replies: readonly IssueComment[];
}): Promise<IssueComment | null> => {
  const [reply, ...rest] = replies;
  if (reply === undefined) {
    return null;
  }
  return (await canWrite({ gh, login: reply.login })) ? reply : firstWriter({ gh, replies: rest });
};

// The first reply from someone with write access after the latest blocked comment, and its run.
export const findBlockedReply = async ({
  gh,
  issue,
}: {
  gh: Exec;
  issue: number;
}): Promise<BlockedReply | null> => {
  const comments = await readComments({ gh, issue });
  const at = await lastAsked({ gh, comments });
  const runId = BLOCKED_MARKER_PATTERN.exec(comments[at]?.body ?? '')?.[1];
  if (runId === undefined || !RUN_ID_PATTERN.test(runId)) {
    return null;
  }
  const replies = comments.slice(at + 1).filter(({ body }) => !body.includes(OWN_MARKER));
  const reply = await firstWriter({ gh, replies });
  if (reply === null) {
    return null;
  }
  const plan = PLAN_PATTERN.exec(comments[at]?.body ?? '')?.[1];
  return {
    runId,
    reply: { author: reply.login, body: reply.body },
    ...(plan === undefined ? {} : { plan }),
  };
};
