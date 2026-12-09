import { READY_LABEL } from '#/issues';
import { COMMENT_MARKER, HITL_LABEL, REASON_LIMIT, VERDICT } from './constants.ts';
import type { Decision, TriageAction } from './types.ts';

// The reason comes from an agent that read untrusted text: it must not ping anyone.
const safe = (reason: string) => reason.slice(0, REASON_LIMIT).replaceAll('@', '@​');

const comment = (text: string) => `${COMMENT_MARKER}\n${text}`;

const isTrusted = ({ author, trusted }: { author: string; trusted: readonly string[] }) =>
  trusted.some((login) => login.toLowerCase() === author.toLowerCase());

const proposal = (criteria: readonly string[]) =>
  [
    'Proposed acceptance criteria, from your answers:',
    '',
    ...criteria.map((line) => `- [ ] ${safe(line)}`),
    '',
    'Add them to the issue if they are right, then label it `agent-ready`.',
  ].join('\n');

const unclearText = ({ decision, reason }: { decision: Decision; reason: string }) =>
  decision.criteria === undefined
    ? `Questions before an agent can take this issue:\n\n${reason}\n\nAnswer in a comment. The next triage proposes acceptance criteria from your answers.`
    : proposal(decision.criteria);

const personOnlyNote = (personOnly: Decision['personOnly']) => {
  const found = personOnly ?? [];
  const automated = found.filter(({ automated }) => automated !== undefined);
  const manual = found.filter(({ automated }) => automated === undefined);
  return [
    ...(automated.length === 0
      ? []
      : [
          'A sandbox cannot check these criteria, but a machine can. Proposed automated forms:',
          '',
          ...automated.map(
            ({ criterion, automated: form }) => `- [ ] ${safe(criterion)}: ${safe(form ?? '')}`,
          ),
          '',
        ]),
    ...(manual.length === 0
      ? []
      : [
          'Only a person can check these. They never block the merge: a follow-up issue lists them.',
          '',
          ...manual.map(({ criterion, reason }) => `- ${safe(criterion)}: ${safe(reason ?? '')}`),
          '',
        ]),
  ]
    .join('\n')
    .trim();
};

const withNote = ({ text, decision }: { text: string | null; decision: Decision }) => {
  const note = personOnlyNote(decision.personOnly);
  if (note === '') {
    return text;
  }
  return text === null ? comment(note) : `${text}\n\n${note}`;
};

// Labels go only on issues the owner or a trusted author wrote. Anyone else's get a suggestion.
export const planAction = ({
  author,
  trusted,
  decision,
}: {
  author: string;
  trusted: readonly string[];
  decision: Decision;
}): TriageAction => {
  const reason = safe(decision.reason);
  if (decision.verdict === VERDICT.unclear) {
    return { label: null, comment: comment(unclearText({ decision, reason })) };
  }
  if (!isTrusted({ author, trusted })) {
    return {
      label: null,
      comment: withNote({
        text: comment(
          `sandwright triage suggests \`${decision.verdict}\`: ${reason}\n\nIt labels only issues by the repo owner or a trusted author. A maintainer can add the label after reading the issue.`,
        ),
        decision,
      }),
    };
  }
  if (decision.verdict === VERDICT.hitl) {
    return { label: HITL_LABEL, comment: comment(`A person must do part of this: ${reason}`) };
  }
  return { label: READY_LABEL, comment: withNote({ text: null, decision }) };
};
