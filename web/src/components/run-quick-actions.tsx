import { CheckIcon, CirclePlayIcon, EllipsisIcon, RotateCcwIcon } from 'lucide-react';
import { useState, type ReactNode } from 'react';

import { Button } from '@/components/ui/button';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { QuickActs } from '@/hooks/use-quick-acts';
import { quickActions, type QuickAction } from '@/lib/quick-actions';
import { runTitle } from '@/lib/runs';
import type { RunRecord } from '@/lib/types';

import { ProjectConfirm, type ConfirmRequest } from './project-confirm';

const LABELS: Readonly<Record<QuickAction, string>> = {
  continue: 'Continue',
  retry: 'Retry',
  resolve: 'Resolve',
  discard: 'Discard',
};

const ICONS: Readonly<Record<QuickAction, ReactNode>> = {
  continue: <CirclePlayIcon aria-hidden="true" />,
  retry: <RotateCcwIcon aria-hidden="true" />,
  resolve: <CheckIcon aria-hidden="true" />,
  discard: null,
};

// A card's recommended step as one button, its other allowed actions in a menu.
export const RunQuickActions = ({
  run,
  quick,
}: {
  readonly run: RunRecord;
  readonly quick: QuickActs;
}) => {
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const { primary, more } = quickActions(run);
  const failure = quick.failures.get(run.id);
  if (primary === null && more.length === 0) {
    return null;
  }
  const title = runTitle(run);
  const act = (action: QuickAction) => quick.act({ action, id: run.id });
  const choose = (action: QuickAction) => () => {
    if (action === 'discard') {
      setConfirm({
        question: `Discard ${title}?`,
        detail: 'Its branch and unmerged commits are deleted.',
        label: 'Discard',
        onConfirm: () => act('discard'),
      });
      return;
    }
    void act(action);
  };
  return (
    // Clicks here act on the run: they must not reach the row, which opens the drawer.
    <div
      className="mt-2 flex flex-col gap-1"
      onClick={(event) => {
        event.stopPropagation();
      }}
    >
      <div className="flex items-center gap-1">
        {primary === null ? null : (
          <Button variant="outline" size="sm" onClick={choose(primary)}>
            {ICONS[primary]}
            {LABELS[primary]}
          </Button>
        )}
        {more.length === 0 ? null : (
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon-sm" aria-label={`More actions for ${title}`}>
                <EllipsisIcon aria-hidden="true" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="start">
              {more.map((action) => (
                <DropdownMenuItem key={action} onSelect={choose(action)}>
                  {LABELS[action]}
                </DropdownMenuItem>
              ))}
            </DropdownMenuContent>
          </DropdownMenu>
        )}
      </div>
      {failure === undefined ? null : <p className="text-xs text-status-failed">{failure}</p>}
      <ProjectConfirm
        request={confirm}
        onClose={() => {
          setConfirm(null);
        }}
      />
    </div>
  );
};
