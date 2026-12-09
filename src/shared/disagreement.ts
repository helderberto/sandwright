import type { Reply, ReviewFinding } from './review-types.ts';

export const DISAGREEMENT = 'Reviewer and author disagree.';

export const DECISION_NOTES = {
  keepAuthor: "Keep the author's approach.",
  followReviewer: 'Do what the reviewer asks.',
} as const;

export const DECISION = {
  keepAuthor: 'keep-author',
  followReviewer: 'follow-reviewer',
  note: 'note',
} as const;

export interface Decision {
  readonly kind: (typeof DECISION)[keyof typeof DECISION];
  readonly text: string;
}

// Under the note cap a person's answer has, so the options always fit.
const QUESTION_CAP = 1500;
const TRIMMED = '… (trimmed)';

const where = ({ file, line }: ReviewFinding) => {
  if (file === '') {
    return '';
  }
  return line === null ? `\`${file}\`: ` : `\`${file}:${line}\`: `;
};

const capped = (text: string, cap: number) =>
  text.length <= cap ? text : `${text.slice(0, cap - TRIMMED.length)}${TRIMMED}`;

const authorLines = ({
  replies,
  asked,
}: {
  replies: readonly Reply[];
  asked: readonly ReviewFinding[];
}) => {
  const held = replies.filter(({ fixed }) => !fixed);
  if (held.length === 0) {
    return replies.length === 0 ? ['it changed the code and did not reply.'] : ['it fixed them.'];
  }
  return held.map(({ finding, text }) => {
    const earlier = asked[finding - 1];
    return `- ${earlier === undefined ? '' : `${where(earlier)}${earlier.problem}: `}${text}`;
  });
};

// One question for the person when the rounds ran out with the reviewer still asking for changes.
export const disagreementQuestion = ({
  findings,
  replies,
  asked,
}: {
  findings: readonly ReviewFinding[];
  replies: readonly Reply[];
  asked: readonly ReviewFinding[];
}) => {
  const [first = '', ...rest] = authorLines({ replies, asked });
  const sides = [
    'Reviewer says:',
    ...findings.map((finding) => `- ${where(finding)}${finding.problem}`),
    `Author says: ${first}`,
    ...rest,
  ].join('\n');
  const options = `Which? Answer "${DECISION_NOTES.keepAuthor}", "${DECISION_NOTES.followReviewer}", or write a short note.`;
  const head = `${DISAGREEMENT} `;
  return `${head}${capped(sides, QUESTION_CAP - head.length - options.length - 2)}\n\n${options}`;
};

export const isDisagreement = (error: string | null) => error?.startsWith(DISAGREEMENT) === true;

const normal = (text: string) =>
  text
    .trim()
    .replace(/[.!\s]+$/, '')
    .toLowerCase();

const OPTIONS: ReadonlyMap<string, Decision['kind']> = new Map([
  [normal(DECISION_NOTES.keepAuthor), DECISION.keepAuthor],
  [normal(DECISION_NOTES.followReviewer), DECISION.followReviewer],
]);

export const decisionOf = (text: string): Decision => ({
  kind: OPTIONS.get(normal(text)) ?? DECISION.note,
  text: text.trim(),
});

const BRIEFS: Readonly<Record<Decision['kind'], (text: string) => string>> = {
  'keep-author': () =>
    "A person settled the disagreement: keep the author's approach. Don't change the code to satisfy the disputed findings.",
  'follow-reviewer': () =>
    'A person settled the disagreement: do what the reviewer asks. Fix each finding.',
  note: (text) => `A person settled the disagreement. Their decision: ${text}`,
};

const inert = (text: string) => text.replaceAll('{{', '{ {').replaceAll('}}', '} }');

// What the author acts on and the reviewer judges against, once a person has decided.
export const decisionBrief = ({ kind, text }: Decision) => inert(BRIEFS[kind](text));
