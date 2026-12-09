import type { Exec } from '#/exec';
import {
  createRedact,
  REVIEW_VERDICT,
  type PostedReview,
  type PullRef,
  type Review,
  type ReviewFinding,
} from '#/shared';
import { REVIEWER_MARKER } from './constants.ts';

const EVENT = { approve: 'APPROVE', changes: 'REQUEST_CHANGES', plain: 'COMMENT' } as const;

const post = (path: string, fields: readonly string[]) => [
  'api',
  '--method',
  'POST',
  path,
  ...fields,
];

// One line comment, or null when GitHub refuses it, such as a line outside the diff.
const postComment = async ({
  gh,
  pull,
  sha,
  finding,
  body,
}: {
  gh: Exec;
  pull: PullRef;
  sha: string;
  finding: ReviewFinding;
  body: string;
}): Promise<number | null> => {
  if (finding.file === '' || finding.line === null) {
    return null;
  }
  try {
    const created = await gh(
      post(`repos/{owner}/{repo}/pulls/${pull.number}/comments`, [
        '-f',
        `body=${body}`,
        '-f',
        `commit_id=${sha}`,
        '-f',
        `path=${finding.file}`,
        '-F',
        `line=${finding.line}`,
        '-f',
        'side=RIGHT',
      ]),
    );
    return (JSON.parse(created) as { id: number }).id;
  } catch {
    return null;
  }
};

const where = ({ file, line }: ReviewFinding) => {
  if (file === '') {
    return '';
  }
  return line === null ? `\`${file}\`: ` : `\`${file}:${line}\`: `;
};

// Posts the review's findings as line comments, then its verdict. A finding that can't be a line
// comment goes into the verdict's body. GitHub refuses an approval or a request for changes on
// your own pull request: it is then posted as a plain review.
export const postFindings = async ({
  tools,
  run,
}: {
  tools: { gh: Exec; git: Exec };
  run: { pull: PullRef; review: Review; secrets: readonly string[] };
}): Promise<PostedReview> => {
  const { pull, review } = run;
  const mask = createRedact(run.secrets);
  const sha = (await tools.git(['rev-parse', pull.branch])).trim();
  const comments = await review.findings.reduce<Promise<readonly (number | null)[]>>(
    async (done, finding) => [
      ...(await done),
      await postComment({
        gh: tools.gh,
        pull,
        sha,
        finding,
        body: `${REVIEWER_MARKER} ${mask(finding.problem)}`,
      }),
    ],
    Promise.resolve([]),
  );
  const unplaced = review.findings.filter((_, index) => comments[index] === null);
  const approved = review.verdict === REVIEW_VERDICT.approve;
  const body = [
    `${REVIEWER_MARKER} ${approved ? 'approved' : 'changes requested'}.`,
    ...(unplaced.length === 0
      ? []
      : [unplaced.map((finding) => `- ${where(finding)}${mask(finding.problem)}`).join('\n')]),
  ].join('\n\n');
  const path = `repos/{owner}/{repo}/pulls/${pull.number}/reviews`;
  const event = approved ? EVENT.approve : EVENT.changes;
  await tools
    .gh(post(path, ['-f', `event=${event}`, '-f', `body=${body}`]))
    .catch(() => tools.gh(post(path, ['-f', `event=${EVENT.plain}`, '-f', `body=${body}`])));
  return { pull, comments };
};
