import type { CauseStep } from '#/shared';

import { recommendedStep } from './quick-actions';
import type { RunRecord } from './types';

export interface InboxSection {
  readonly title: string;
  readonly step: CauseStep;
  readonly runs: readonly RunRecord[];
}

const ORDER: readonly {
  readonly title: string;
  readonly step: CauseStep;
  readonly asks: boolean;
}[] = [
  { title: 'Asks you', step: 'continue', asks: true },
  { title: 'Continue', step: 'continue', asks: false },
  { title: 'Retry', step: 'retry', asks: false },
  { title: 'Resolve', step: 'resolve', asks: false },
];

// Needs you as an inbox: what asks a question first, then by the step that clears each run.
export const inboxSections = (runs: readonly RunRecord[]): readonly InboxSection[] =>
  ORDER.map(({ title, step, asks }) => ({
    title,
    step,
    runs: runs.filter(
      (run) => (run.status === 'blocked') === asks && recommendedStep(run) === step,
    ),
  })).filter((section) => section.runs.length > 0);
