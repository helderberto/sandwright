import type { LabelNames } from '#/labels';
import {
  DECISION_NOTES,
  findSecret,
  isDisagreement,
  isPlanWait,
  PLAN_WAIT,
  shortRunId,
  type RunRecord,
} from '#/shared';
import { blockedMarker, PLAN_END, PLAN_START, WITHHELD } from './constants.ts';
import { safeText } from './safe-text.ts';

const planComment = ({
  record,
  secrets,
  labels,
}: {
  record: RunRecord;
  secrets: readonly string[];
  labels: LabelNames;
}) => {
  const plan = (record.error ?? '')
    .slice(PLAN_WAIT.length)
    .split('\n')
    .map((line) => (findSecret({ text: line, secrets }) ? WITHHELD : line))
    .join('\n')
    .trim();
  return [
    blockedMarker(record.id),
    `**Plan: run ${shortRunId(record.id)} waits for your approval, and no code is written until you give it.**`,
    '',
    PLAN_START,
    plan,
    PLAN_END,
    '',
    `Approve it with a reaction on this comment or the \`${labels.planOk}\` label: only someone with write access can approve. Reply on this issue to ask for changes, and sandwright posts a revised plan.`,
    `Once approved, sandwright builds the plan on \`${record.branch}\`.`,
  ].join('\n');
};

// The agent's question for a person, and how to answer it from the issue.
export const blockedComment = ({
  record,
  secrets,
  labels,
}: {
  record: RunRecord;
  secrets: readonly string[];
  labels: LabelNames;
}) =>
  isPlanWait(record)
    ? planComment({ record, secrets, labels })
    : [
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
