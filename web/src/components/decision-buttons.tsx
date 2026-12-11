import { DECISION_NOTES, isDisagreement } from '#/shared';

import { actionKey } from '@/lib/activity';
import { TAP } from '@/lib/phone';
import type { RunRecord } from '@/lib/types';

import { ActionButton } from './action-button';

const OPTIONS = [
  { label: "Keep the author's approach", note: DECISION_NOTES.keepAuthor },
  { label: 'Do what the reviewer asks', note: DECISION_NOTES.followReviewer },
] as const;

const asksForDecision = (run: RunRecord) =>
  run.status === 'blocked' && isDisagreement(run.error) && run.allowedActions.includes('continue');

interface DecisionButtonsProps {
  readonly run: RunRecord;
  // Null when the device can't act, as on a remote session.
  readonly onChoose: ((note: string) => void) | null;
}

// One tap answers a review that didn't converge: the note is the decision, sent as a continue.
export const DecisionButtons = ({ run, onChoose }: DecisionButtonsProps) =>
  onChoose !== null && asksForDecision(run) ? (
    <div className="flex flex-col gap-2">
      {OPTIONS.map(({ label, note }) => (
        <ActionButton
          key={note}
          variant="outline"
          className={TAP}
          pendingLabel="Continuing…"
          busyKeys={[actionKey({ action: 'continue', id: run.id })]}
          onClick={() => {
            onChoose(note);
          }}
        >
          {label}
        </ActionButton>
      ))}
    </div>
  ) : null;
