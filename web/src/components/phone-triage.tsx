import { useId, useState } from 'react';

import { explainError } from '#/shared';

import { Button } from '@/components/ui/button';
import { useDrag } from '@/hooks/use-drag';
import type { QuickRequest } from '@/hooks/use-quick-acts';
import { swipeOf } from '@/lib/gesture';
import { TAP } from '@/lib/phone';
import { QUICK_LABELS, quickActions } from '@/lib/quick-actions';
import { repoName, runTitle } from '#/run-view';
import type { RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

import { StatusBadge } from './status-badge';

// sandwright continue takes no longer note.
const NOTE_CAP = 2000;

type Step = 'continue' | 'retry' | 'resolve';

const HELD: Readonly<Record<Step, string>> = {
  continue: 'Continuing',
  retry: 'Retrying',
  resolve: 'Resolving',
};

export type HoldStep = (request: QuickRequest, text: string) => void;

// Focused as the tap that opened it commits, so the keyboard opens and dictation is one tap away.
const focusOnMount = (element: HTMLTextAreaElement | null) => {
  element?.focus();
};

const reasonOf = (run: RunRecord) =>
  run.error === null
    ? null
    : explainError({ error: run.error, budget: run.batch?.budget, prUrl: run.prUrl }).title;

const NoteBox = ({
  note,
  onNote,
}: {
  readonly note: string;
  readonly onNote: (note: string) => void;
}) => {
  const id = useId();
  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm text-muted-foreground">
        Note for the next pass
      </label>
      <textarea
        ref={focusOnMount}
        id={id}
        value={note}
        maxLength={NOTE_CAP}
        rows={3}
        enterKeyHint="send"
        className={cn(
          TAP,
          'w-full rounded-lg border border-input bg-surface px-3 py-2 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/25',
        )}
        onChange={(event) => {
          onNote(event.target.value);
        }}
      />
    </div>
  );
};

const TriageCard = ({
  run,
  position,
  canAct,
  onStep,
  onSkip,
}: {
  readonly run: RunRecord;
  readonly position: string;
  readonly canAct: boolean;
  readonly onStep: HoldStep;
  readonly onSkip: () => void;
}) => {
  const [note, setNote] = useState<string | null>(null);
  const step = canAct ? quickActions(run).primary : null;
  const resolve = canAct && run.allowedActions.includes('resolve');
  const title = runTitle(run);
  const send = (action: Step) => {
    const text = note?.trim() ?? '';
    const request = {
      action,
      id: run.id,
      ...(action === 'continue' && text !== '' ? { note: text } : {}),
    };
    onStep(request, `${HELD[action]} ${title}.`);
  };
  const { delta, handlers } = useDrag((end) => {
    const swipe = swipeOf(end);
    if (swipe === 'right' && step !== null) {
      send(step);
    }
    if (swipe === 'left' && resolve) {
      send('resolve');
    }
  });
  const reason = reasonOf(run);
  return (
    <div className="flex flex-1 flex-col gap-4">
      <article
        aria-label={title}
        className="flex touch-pan-y flex-col gap-3 rounded-2xl border bg-surface p-5 shadow-sm transition-transform motion-reduce:transition-none"
        style={{ transform: `translateX(${delta.dx}px)` }}
        {...handlers}
      >
        <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
          <span className="flex items-center gap-2">
            <StatusBadge status={run.status} />
            {repoName(run.repo)}
          </span>
          <span className="tabular-nums">{position}</span>
        </div>
        <h2 className="text-lg font-semibold break-words">{title}</h2>
        {reason === null ? null : <p className="truncate text-sm">{reason}</p>}
        {step === null ? null : (
          <p className="text-xs text-muted-foreground">
            {`Swipe right to ${QUICK_LABELS[step].toLowerCase()}${resolve ? ', left to resolve' : ''}.`}
          </p>
        )}
      </article>
      {note === null ? null : <NoteBox note={note} onNote={setNote} />}
      <div className="mt-auto flex flex-col gap-2">
        <div className="grid grid-cols-3 gap-2">
          {step === 'continue' && note === null ? (
            <Button
              variant="outline"
              className={TAP}
              onClick={() => {
                setNote('');
              }}
            >
              Add a note
            </Button>
          ) : (
            <span />
          )}
          {resolve && step !== 'resolve' ? (
            <Button
              variant="outline"
              className={TAP}
              onClick={() => {
                send('resolve');
              }}
            >
              Resolve
            </Button>
          ) : (
            <span />
          )}
          <Button variant="ghost" className={TAP} onClick={onSkip}>
            Skip
          </Button>
        </div>
        {step === null ? null : (
          <Button
            className={cn(TAP, 'h-14 w-full text-base')}
            onClick={() => {
              send(step);
            }}
          >
            {QUICK_LABELS[step]}
          </Button>
        )}
      </div>
    </div>
  );
};

// Needs attention on a phone: one run per screen, its recommended step under the thumb.
export const PhoneTriage = ({
  runs,
  canAct,
  onStep,
}: {
  readonly runs: readonly RunRecord[];
  readonly canAct: boolean;
  readonly onStep: HoldStep;
}) => {
  const [skipped, setSkipped] = useState(0);
  const index = runs.length === 0 ? 0 : skipped % runs.length;
  const run = runs[index];
  if (run === undefined) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Nothing needs you.</p>;
  }
  return (
    <TriageCard
      key={run.id}
      run={run}
      position={`${index + 1} of ${runs.length}`}
      canAct={canAct}
      onStep={onStep}
      onSkip={() => {
        setSkipped((count) => count + 1);
      }}
    />
  );
};
