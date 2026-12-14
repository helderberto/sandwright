import type { Exec } from '#/exec';
import { BLOCKED_MARKER_PATTERN } from './constants.ts';
import type { IssueComment } from './types.ts';

const WRITE_PERMISSIONS: readonly string[] = ['admin', 'write'];

// Each comment comes as one JSON string per line, so a body's newlines can't split it.
export const readComments = async ({ gh, issue }: { gh: Exec; issue: number }) =>
  (
    await gh([
      'api',
      `repos/{owner}/{repo}/issues/${issue}/comments`,
      '--paginate',
      '--jq',
      '.[] | {id, login: .user.login, body} | @json',
    ])
  )
    .split('\n')
    .filter((line) => line.trim() !== '')
    .map((line): IssueComment => JSON.parse(line));

// maintain reads as write in this field. An unknown login fails: it can't write either.
export const canWrite = async ({ gh, login }: { gh: Exec; login: string }) =>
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

// Anyone can comment a marker: only one a writer posted names the run.
export const lastAsked = async ({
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
