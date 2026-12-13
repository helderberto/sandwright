import type { Exec } from '#/exec';
import { withPullNotes } from './pull-notes.ts';

// gh fills {owner} and {repo} from the repo it runs in.
const comments = (issue: number) => `repos/{owner}/{repo}/issues/${issue}/comments`;

// The id of sandwright's comment holding the marker, so a restart edits it, not a second one.
export const findComment = async ({
  gh,
  at,
}: {
  gh: Exec;
  at: { issue: number; marker: string };
}) => {
  const ids = await gh([
    'api',
    comments(at.issue),
    '--paginate',
    '--jq',
    `.[] | select(.body | contains(${JSON.stringify(at.marker)})) | .id`,
  ]);
  return ids.split('\n').find((id) => id.trim() !== '') ?? null;
};

// A comment sandwright wrote starts with its marker. One that only quotes it is someone else's.
export const readOwnComment = async ({
  gh,
  at,
}: {
  gh: Exec;
  at: { issue: number; marker: string };
}) => {
  const lines = await gh([
    'api',
    comments(at.issue),
    '--paginate',
    '--jq',
    `.[] | select(.body | startswith(${JSON.stringify(at.marker)})) | {id, body} | tojson`,
  ]);
  const first = lines.split('\n').find((line) => line.trim() !== '');
  if (first === undefined) {
    return null;
  }
  const { id, body } = JSON.parse(first) as { id: number; body: string };
  return { id: String(id), body };
};

// -f sends the body as a raw string: a body starting with @ is never read as a file.
export const postComment = async ({ gh, at }: { gh: Exec; at: { issue: number; body: string } }) =>
  (await gh(['api', comments(at.issue), '-f', `body=${at.body}`, '--jq', '.id'])).trim();

export const editComment = async ({ gh, at }: { gh: Exec; at: { id: string; body: string } }) => {
  await gh([
    'api',
    '-X',
    'PATCH',
    `repos/{owner}/{repo}/issues/comments/${at.id}`,
    '-f',
    `body=${at.body}`,
    '--silent',
  ]);
};

export const updatePullNotes = async ({
  gh,
  at,
}: {
  gh: Exec;
  at: { url: string; section: string };
}) => {
  const body = await gh(['pr', 'view', at.url, '--json', 'body', '--jq', '.body']);
  await gh(['pr', 'edit', at.url, '--body', withPullNotes({ body, section: at.section })]);
};
