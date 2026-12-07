import type { Exec } from '#/exec';
import { RUN_ID_PATTERN } from '#/run-state';
import { BLOCKED_MARKER_PATTERN, OWN_MARKER } from './constants.ts';
import type { BlockedReply, IssueComment } from './types.ts';

const WRITE_PERMISSIONS: readonly string[] = ['admin', 'write'];

// Each comment comes as one JSON string per line, so a body's newlines can't split it.
const readComments = async ({ gh, issue }: { gh: Exec; issue: number }) =>
  (
    await gh([
      'api',
      `repos/{owner}/{repo}/issues/${issue}/comments`,
      '--paginate',
      '--jq',
      '.[] | {login: .user.login, body} | @json',
    ])
  )
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line): IssueComment => JSON.parse(line));

// maintain reads as write in this field. An unknown login fails: it can't write either.
const canWrite = async ({ gh, login }: { gh: Exec; login: string }) =>
  WRITE_PERMISSIONS.includes(
    (
      await gh([
        'api',
        `repos/{owner}/{repo}/collaborators/${encodeURIComponent(login)}/permission`,
        '--jq',
        '.permission',
      ]).catch(() => '')
    ).trim(),
  );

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

// Anyone can comment a marker: only one a writer posted names the run.
const lastAsked = async ({
  gh,
  comments,
}: {
  gh: Exec;
  comments: readonly IssueComment[];
}): Promise<number> => {
  const at = comments.findLastIndex(({ body }) => BLOCKED_MARKER_PATTERN.test(body));
  const comment = comments[at];
  if (comment === undefined || (await canWrite({ gh, login: comment.login }))) {
    return at;
  }
  return lastAsked({ gh, comments: comments.slice(0, at) });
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
  return reply === null ? null : { runId, reply: { author: reply.login, body: reply.body } };
};
