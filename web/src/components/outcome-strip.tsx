import { CheckIcon, SquareIcon } from 'lucide-react';

import { OUTCOME_LABELS, type Outcome, type RunOutcome } from '#/run-view';

import { markOf } from './icon';
import type { MarkIcon } from './status';

// A shape per outcome besides its colour, so colour is never the only cue.
const MARKS: Readonly<Record<Outcome, { readonly icon: MarkIcon; readonly color: string }>> = {
  merged: { icon: markOf('merged'), color: 'text-status-done' },
  done: { icon: CheckIcon, color: 'text-status-done' },
  attention: { icon: markOf('failed'), color: 'text-status-failed' },
  stopped: { icon: SquareIcon, color: 'text-status-stopped' },
};

export const outcomeText = (outcomes: readonly RunOutcome[]): string =>
  `Last ${outcomes.length} ${outcomes.length === 1 ? 'run' : 'runs'}: ${outcomes
    .map(({ outcome }) => OUTCOME_LABELS[outcome])
    .join(', ')}`;

interface OutcomeStripProps {
  readonly outcomes: readonly RunOutcome[];
}

export const OutcomeStrip = ({ outcomes }: OutcomeStripProps) =>
  outcomes.length === 0 ? null : (
    <span role="img" aria-label={outcomeText(outcomes)} className="flex gap-0.5">
      {outcomes.map(({ runId, outcome }) => {
        const { icon: Icon, color } = MARKS[outcome];
        return (
          <Icon key={runId} className={`size-3 ${color}`} strokeWidth={2.5} aria-hidden="true" />
        );
      })}
    </span>
  );
