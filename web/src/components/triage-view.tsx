import { useState, type KeyboardEvent } from 'react';

import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogDescription, DialogTitle } from '@/components/ui/dialog';
import type { QuickActs } from '@/hooks/use-quick-acts';
import type { TriageMode as TriageState } from '@/hooks/use-triage-mode';
import { QUICK_LABELS, quickActions, type QuickAction } from '@/lib/quick-actions';
import { runTitle } from '#/run-view';
import { triageKey, type TriageMove } from '@/lib/triage-keys';
import type { RunRecord } from '@/lib/types';

import { ProjectConfirm, type ConfirmRequest } from './project-confirm';
import { TriageRun } from './triage-run';

const ACTIONS = ['ready', 'close', 'continue', 'retry', 'resolve', 'discard'] as const;

const KEYS: Readonly<Partial<Record<QuickAction, string>>> = {
  continue: 'c',
  retry: 'r',
  resolve: 'e',
  discard: 'x',
};

const isTyping = (target: EventTarget) =>
  target instanceof HTMLElement && target.matches('input, textarea, select');

const keyInput = (event: KeyboardEvent) => ({
  key: event.key,
  ctrlKey: event.ctrlKey,
  metaKey: event.metaKey,
  altKey: event.altKey,
  typing: isTyping(event.target),
});

interface DoneProps {
  readonly onClose: () => void;
}

const Done = ({ onClose }: DoneProps) => (
  <div className="flex flex-col items-start gap-3 py-6">
    <p className="text-sm">No runs left to triage.</p>
    <Button size="sm" onClick={onClose}>
      Back to Needs attention
    </Button>
  </div>
);

interface TriageViewProps {
  // The runs to step through, fixed when triage opened.
  readonly ids: readonly string[];
  // Every run, for each one's latest record.
  readonly runs: readonly RunRecord[];
  // Null when the page can't write, as in LAN mode.
  readonly quick: QuickActs | null;
  readonly onClose: () => void;
}

// Steps through the runs that needed attention when it opened, one decision at a time.
export const TriageView = ({ ids, runs, quick, onClose }: TriageViewProps) => {
  const [index, setIndex] = useState(0);
  const [note, setNote] = useState('');
  const [confirm, setConfirm] = useState<ConfirmRequest | null>(null);
  const run = runs.find((each) => each.id === ids[index]) ?? null;
  const allowed =
    quick === null || run === null
      ? []
      : ACTIONS.filter((action) => run.allowedActions.includes(action));
  const primary = run === null ? null : quickActions(run).primary;
  const go = (to: number) => {
    setIndex(Math.min(ids.length, Math.max(0, to)));
    setNote('');
  };
  const act = (action: QuickAction) => {
    if (quick === null || run === null || !allowed.includes(action)) {
      return;
    }
    const text = note.trim();
    const request = {
      action,
      id: run.id,
      ...(action === 'continue' && text !== '' ? { note: text } : {}),
    };
    if (action === 'discard') {
      setConfirm({
        question: `Discard ${runTitle(run)}?`,
        detail: 'Its branch and unmerged commits are deleted.',
        label: 'Discard',
        onConfirm: () => {
          go(index + 1);
          return quick.act(request);
        },
      });
      return;
    }
    void quick.act(request);
    go(index + 1);
  };
  const move = (to: TriageMove) => {
    if (to === 'next' || to === 'previous') {
      go(index + (to === 'next' ? 1 : -1));
      return;
    }
    act(to);
  };
  const done = index >= ids.length;
  return (
    <>
      <Dialog
        open
        onOpenChange={(open) => {
          if (!open) {
            onClose();
          }
        }}
      >
        <DialogContent
          placement="centered"
          className="top-0 left-0 flex h-dvh max-h-dvh w-full max-w-none translate-x-0 translate-y-0 flex-col rounded-none sm:top-1/2 sm:left-1/2 sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:w-[calc(100%-2rem)] sm:max-w-3xl sm:-translate-x-1/2 sm:-translate-y-1/2 sm:rounded-xl"
          onKeyDown={(event) => {
            const to = triageKey(keyInput(event));
            if (to !== null) {
              event.preventDefault();
              move(to);
            }
          }}
        >
          <div className="flex flex-col gap-1 pr-10">
            <div className="flex items-baseline gap-3">
              <DialogTitle>Triage</DialogTitle>
              {done ? null : (
                <span className="text-sm text-muted-foreground tabular-nums">
                  {index + 1} of {ids.length}
                </span>
              )}
            </div>
            <DialogDescription>One run at a time. Esc goes back to the list.</DialogDescription>
          </div>
          <div className="min-h-0 flex-1 overflow-y-auto">
            {done ? <Done onClose={onClose} /> : null}
            {!done && run === null ? (
              <p className="text-sm text-muted-foreground">This run is gone.</p>
            ) : null}
            {run === null ? null : (
              <TriageRun
                run={run}
                note={allowed.includes('continue') ? { text: note, onChange: setNote } : null}
              />
            )}
          </div>
          {done ? null : (
            <div className="flex flex-wrap items-center gap-2 border-t pt-4">
              {allowed.map((action) => (
                <Button
                  key={action}
                  size="sm"
                  variant={action === primary ? 'default' : 'outline'}
                  aria-keyshortcuts={KEYS[action]}
                  onClick={() => {
                    act(action);
                  }}
                >
                  {QUICK_LABELS[action]}
                </Button>
              ))}
              <span className="flex-1" />
              <Button
                size="sm"
                variant="ghost"
                aria-keyshortcuts="p"
                disabled={index === 0}
                onClick={() => {
                  go(index - 1);
                }}
              >
                Back
              </Button>
              <Button
                size="sm"
                variant="ghost"
                aria-keyshortcuts="n"
                onClick={() => {
                  go(index + 1);
                }}
              >
                Skip
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
      <ProjectConfirm
        request={confirm}
        onClose={() => {
          setConfirm(null);
        }}
      />
    </>
  );
};

interface TriageModeProps {
  readonly triage: TriageState;
  readonly runs: readonly RunRecord[];
  readonly quick: QuickActs | null;
}

// Triage mode while it's open. Each opening starts afresh on the first run.
export const TriageMode = ({ triage, runs, quick }: TriageModeProps) =>
  triage.ids === null ? null : (
    <TriageView ids={triage.ids} runs={runs} quick={quick} onClose={triage.close} />
  );
