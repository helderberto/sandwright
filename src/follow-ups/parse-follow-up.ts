import { FOLLOW_UP_HEADING } from './constants.ts';
import type { Criterion, FollowUp, RawIssue } from './types.ts';

const BOX = /^- \[( |x|X)\] (.*)$/;

const criteriaOf = (body: string): readonly Criterion[] =>
  body.split('\n').flatMap((line) => {
    const [, mark, text] = BOX.exec(line.trim()) ?? [];
    return mark === undefined || text === undefined ? [] : [{ text, done: mark !== ' ' }];
  });

const after = ({ body, label }: { body: string; label: RegExp }) => label.exec(body)?.[1] ?? null;

// The follow-up an issue is, or null for any other issue.
export const parseFollowUp = (issue: RawIssue): FollowUp | null => {
  const { body } = issue;
  if (!body.includes(FOLLOW_UP_HEADING) || !body.includes('Built by sandwright.')) {
    return null;
  }
  const original = after({ body, label: /Original issue: #(\d+)/ });
  return {
    number: issue.number,
    title: issue.title,
    url: issue.url,
    runId: after({ body, label: /<!-- sandwright:follow-up:([A-Za-z0-9._-]+) -->/ }),
    pr: after({ body, label: /Pull request: (\S+)/ }),
    original: original === null ? null : Number(original),
    criteria: criteriaOf(body),
    comments: issue.comments.map((comment) => ({
      id: comment.id,
      author: comment.author?.login ?? '',
      body: comment.body,
    })),
  };
};
