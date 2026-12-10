import type { Exec } from '#/exec';

const MARKER = '<!-- sandwright-morning-report -->';

const TITLE = 'Sandwright morning report';

const BODY = `${MARKER}\nThe morning report, updated each day in the comment below. Pinned by sandwright.`;

interface Found {
  readonly number: number;
}

interface Comment {
  readonly id: number;
  readonly body: string;
}

const issueNumber = (url: string): number => Number(url.trim().split('/').at(-1));

// One pinned issue per project, made by us. A person's issue with the same title is left alone.
const findOrOpen = async (gh: Exec): Promise<number> => {
  const found = JSON.parse(
    await gh([
      'issue',
      'list',
      '--state',
      'open',
      '--author',
      '@me',
      '--search',
      `"${TITLE}" in:title`,
      '--json',
      'number',
    ]),
  ) as readonly Found[];
  if (found[0] !== undefined) {
    return found[0].number;
  }
  const number = issueNumber(await gh(['issue', 'create', '--title', TITLE, '--body', BODY]));
  await gh(['issue', 'pin', String(number)]).catch(() => '');
  return number;
};

// Comments the report on the project's pinned issue, or edits the day before's comment.
export const postReport = async ({
  gh,
  text,
  redact,
}: {
  gh: Exec;
  text: string;
  redact: (text: string) => string;
}) => {
  const number = await findOrOpen(gh);
  const comments = `repos/{owner}/{repo}/issues/${number}/comments`;
  const existing = (
    JSON.parse(
      await gh(['api', `${comments}?per_page=100`, '--method', 'GET']),
    ) as readonly Comment[]
  ).find(({ body }) => body.startsWith(MARKER));
  const body = `body=${MARKER}\n${redact(text)}`;
  await (existing === undefined
    ? gh(['api', comments, '--method', 'POST', '--raw-field', body])
    : gh([
        'api',
        `repos/{owner}/{repo}/issues/comments/${existing.id}`,
        '--method',
        'PATCH',
        '--raw-field',
        body,
      ]));
};
