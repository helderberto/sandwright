import type { LabelNames } from '#/labels';
import { COMMENT_MARKER, REASON_LIMIT, VERDICT } from './constants.ts';
import type { Decision, TriageAction } from './types.ts';

// The reason comes from an agent that read untrusted text: it must not ping anyone.
const safe = (reason: string) => reason.slice(0, REASON_LIMIT).replaceAll('@', '@​');

const comment = (text: string) => `${COMMENT_MARKER}\n${text}`;

const isTrusted = ({ author, trusted }: { author: string; trusted: readonly string[] }) =>
  trusted.some((login) => login.toLowerCase() === author.toLowerCase());

const proposal = ({ criteria, labels }: { criteria: readonly string[]; labels: LabelNames }) =>
  [
    'Proposed acceptance criteria, from your answers:',
    '',
    ...criteria.map((line) => `- [ ] ${safe(line)}`),
    '',
    `Add them to the issue if they are right, then label it \`${labels.ready}\`.`,
  ].join('\n');

const unclearText = ({
  decision,
  reason,
  labels,
}: {
  decision: Decision;
  reason: string;
  labels: LabelNames;
}) =>
  decision.criteria === undefined
    ? `Questions before an agent can take this issue:\n\n${reason}\n\nAnswer in a comment. The next triage proposes acceptance criteria from your answers.`
    : proposal({ criteria: decision.criteria, labels });

// Labels go only on issues the owner or a trusted author wrote. Anyone else's get a suggestion.
export const planAction = ({
  author,
  trusted,
  decision,
  labels,
}: {
  author: string;
  trusted: readonly string[];
  decision: Decision;
  labels: LabelNames;
}): TriageAction => {
  const reason = safe(decision.reason);
  if (decision.verdict === VERDICT.unclear) {
    return { label: null, comment: comment(unclearText({ decision, reason, labels })) };
  }
  if (!isTrusted({ author, trusted })) {
    return {
      label: null,
      comment: comment(
        `sandwright triage suggests \`${decision.verdict === VERDICT.human ? labels.human : labels.ready}\`: ${reason}\n\nIt labels only issues by the repo owner or a trusted author. A maintainer can add the label after reading the issue.`,
      ),
    };
  }
  if (decision.verdict === VERDICT.human) {
    return { label: labels.human, comment: comment(`A person must do part of this: ${reason}`) };
  }
  return { label: labels.ready, comment: null };
};
