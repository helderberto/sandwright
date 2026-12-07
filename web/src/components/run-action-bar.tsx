import { CirclePlayIcon, RotateCcwIcon, SquareIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import type { ActOnRun } from '@/lib/run-actions';
import type { RunAction, RunRecord } from '@/lib/types';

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

// The run actions its record allows, through the dashboard's write routes.
export const RunActionBar = ({
  run,
  onAct,
}: {
  readonly run: RunRecord;
  // Null when the dashboard can't write, as in LAN mode.
  readonly onAct: ActOnRun | null;
}) => {
  const [pending, setPending] = useState(false);
  const buttons = BUTTONS.filter(({ action }) => run.allowedActions.includes(action));
  const discard = run.allowedActions.includes('discard');
  if (onAct === null || (buttons.length === 0 && !discard)) {
    return null;
  }
  return (
    <section aria-label="Actions" className="flex flex-wrap items-start gap-2">
      {buttons.map(({ action, label, icon }) => (
        <Button
          key={action}
          variant="outline"
          size="sm"
          disabled={pending}
          onClick={() => {
            setPending(true);
            const id = action === 'stopBatch' ? run.batchId : run.id;
            void onAct({ action, id, body: {} }).finally(() => {
              setPending(false);
            });
          }}
        >
          {icon}
          {label}
        </Button>
      ))}
      {discard ? <RunDiscard key={run.id} run={run} onAct={onAct} /> : null}
    </section>
  );
};
