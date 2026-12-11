import { CirclePlayIcon, RotateCcwIcon, SquareIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { actionKey, present } from '@/lib/activity';
import type { ActOnRun } from '@/lib/run-actions';
import type { RunAction, RunRecord } from '@/lib/types';

import { ActionButton } from './action-button';
import { ConfirmAction } from './confirm-action';
import { RunDiscard } from './run-discard';

interface ButtonSpec {
  readonly action: RunAction;
  readonly label: string;
  readonly icon: ReactNode;
}

const BUTTONS: readonly ButtonSpec[] = [
  { action: 'stop', label: 'Stop', icon: <SquareIcon aria-hidden="true" /> },
  { action: 'stopBatch', label: 'Stop batch', icon: <SquareIcon aria-hidden="true" /> },
  { action: 'retry', label: 'Retry', icon: <RotateCcwIcon aria-hidden="true" /> },
  { action: 'continue', label: 'Continue', icon: <CirclePlayIcon aria-hidden="true" /> },
];

interface RunActionBarProps {
  readonly run: RunRecord;
  // Null when the dashboard can't write, as in LAN mode.
  readonly onAct: ActOnRun | null;
}

// The run actions its record allows, through the dashboard's write routes.
export const RunActionBar = ({ run, onAct }: RunActionBarProps) => {
  const [pending, setPending] = useState<RunAction | null>(null);
  const buttons = BUTTONS.filter(({ action }) => run.allowedActions.includes(action));
  const discard = run.allowedActions.includes('discard');
  const approve = run.allowedActions.includes('approve');
  if (onAct === null || (buttons.length === 0 && !discard && !approve)) {
    return null;
  }
  return (
    <section aria-label="Actions" className="flex flex-wrap items-start gap-2">
      {buttons.map(({ action, label, icon }) => (
        <ActionButton
          key={action}
          variant="outline"
          size="sm"
          icon={icon}
          pending={pending === action}
          disabled={pending !== null}
          pendingLabel={`${present(action)}…`}
          busyKeys={[actionKey({ action, id: action === 'stopBatch' ? run.batchId : run.id })]}
          onClick={() => {
            setPending(action);
            const id = action === 'stopBatch' ? run.batchId : run.id;
            void onAct({ action, id, body: {} }).finally(() => {
              setPending(null);
            });
          }}
        >
          {label}
        </ActionButton>
      ))}
      {discard ? <RunDiscard key={run.id} run={run} onAct={onAct} /> : null}
      {approve ? (
        <ConfirmAction
          label="Approve anyway"
          pendingLabel="Approving…"
          question="Open its pull request as it is, over the reviewer?"
          onConfirm={async () => {
            await onAct({ action: 'approve', id: run.id, body: {} });
          }}
        />
      ) : null}
    </section>
  );
};
