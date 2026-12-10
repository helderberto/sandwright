import { DECISION_NOTES, isDisagreement, shortRunId, type RunRecord } from '#/shared';
import { blockedMarker } from './constants.ts';
import { safeText } from './safe-text.ts';

// The agent's question for a person, and how to answer it from the issue.
export const blockedComment = ({
  record,
  secrets,
}: {
  record: RunRecord;
  secrets: readonly string[];
}) =>
  [
    blockedMarker(record.id),
    `**Blocked: run ${shortRunId(record.id)} needs an answer to go on.**`,
    '',
    '```text',
    safeText({ text: record.error ?? '(no reason given)', secrets }),
    '```',
    '',
    ...(isDisagreement(record.error)
      ? [
          `Reply \`${DECISION_NOTES.keepAuthor}\`, \`${DECISION_NOTES.followReviewer}\` or a short note of your own.`,
          '',
        ]
      : []),
    `Reply on this issue to answer. When someone with write access replies, sandwright continues the run on \`${record.branch}\` with the reply as its note.`,
  ].join('\n');
