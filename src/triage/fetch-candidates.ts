import type { Exec } from '#/exec';
import { READY_LABEL } from '#/issues';
import { COMMENT_MARKER, HITL_LABEL, LIST_LIMIT, SPEC_TITLE, TRIAGE_FIELDS } from './constants.ts';
import type { Answer, TriageIssue } from './types.ts';

interface RawIssue {
  readonly number: number;
  readonly title: string;
  readonly body: string;
  readonly labels: readonly { readonly name: string }[];
  readonly author: { readonly login: string };
  readonly comments: readonly {
    readonly body: string;
    readonly author: { readonly login: string };
  }[];
}

const isLabelled = (raw: RawIssue) =>
  raw.labels.some(({ name }) => name === READY_LABEL || name === HITL_LABEL);

// Answered until someone comments after sandwright did.
const isAnswered = (raw: RawIssue) => raw.comments.at(-1)?.body.startsWith(COMMENT_MARKER) ?? false;

const isSandwright = ({ body }: RawIssue['comments'][number]) => body.startsWith(COMMENT_MARKER);

// What people wrote after sandwright's last comment.
const answersOf = (raw: RawIssue): readonly Answer[] =>
  raw.comments
    .slice(raw.comments.findLastIndex(isSandwright) + 1)
    .map(({ body, author }) => ({ author: author.login, body }));

const isCandidate = (raw: RawIssue) =>
  !isLabelled(raw) && !SPEC_TITLE.test(raw.title) && !isAnswered(raw);

export const fetchCandidates = async (gh: Exec): Promise<readonly TriageIssue[]> => {
  const raws: readonly RawIssue[] = JSON.parse(
    await gh(['issue', 'list', '--state', 'open', '--limit', LIST_LIMIT, '--json', TRIAGE_FIELDS]),
  );
  return raws
    .filter(isCandidate)
    .map((raw) => ({
      number: raw.number,
      title: raw.title,
      body: raw.body,
      author: raw.author.login,
      answers: answersOf(raw),
    }))
    .toSorted((a, b) => a.number - b.number);
};
