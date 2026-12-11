import { useState } from 'react';

import { Button } from '@/components/ui/button';
import { useDrag } from '@/hooks/use-drag';
import type { QuickRequest } from '@/hooks/use-quick-acts';
import { swipeOf } from '@/lib/gesture';
import { TAP } from '@/lib/phone';
import { workSummary } from '@/lib/work-summary';
import { QUICK_LABELS, quickActions } from '@/lib/quick-actions';
import { repoName, runTitle } from '#/run-view';
import type { RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

import { DecisionButtons } from './decision-buttons';
import { NoteBox } from './note-box';
import { PhoneRunLinks } from './phone-run-links';
import { SecondaryActions } from './secondary-actions';
import { RunErrorCause } from './run-error-cause';
import { StatusBadge } from './status-badge';

type Step = 'continue' | 'retry' | 'resolve';

const HELD: Readonly<Record<Step, string>> = {
  continue: 'Continuing',
  retry: 'Retrying',
  resolve: 'Resolving',
};

export type HoldStep = (request: QuickRequest, text: string) => void;

const TriageCard = ({
  run,
  position,
  canAct,
  onStep,
  onSkip,
  onOpen,
}: {
  readonly run: RunRecord;
  readonly position: string;
  readonly canAct: boolean;
  readonly onStep: HoldStep;
  readonly onSkip: () => void;
  readonly onOpen: (id: string) => void;
}) => {
  const step = canAct ? quickActions(run).primary : null;
  // A blocked run asked something: the answer box is open from the start.
  const asks = run.status === 'blocked' && step === 'continue';
  const [note, setNote] = useState<string | null>(asks ? '' : null);
  const answered = asks && (note?.trim() ?? '') !== '';
  const work = workSummary(run);
  const resolve = canAct && run.allowedActions.includes('resolve');
  const title = runTitle(run);
  const send = (action: Step, answer?: string) => {
    const text = answer ?? note?.trim() ?? '';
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
        <RunErrorCause run={run} />
        {work === null ? null : <p className="text-xs text-muted-foreground">{work}</p>}
        <PhoneRunLinks run={run} />
        {step === null ? null : (
          <p className="text-xs text-muted-foreground">
            {`Swipe right to ${QUICK_LABELS[step].toLowerCase()}${resolve ? ', left to resolve' : ''}.`}
          </p>
        )}
      </article>
      <DecisionButtons
        run={run}
        onChoose={
          canAct
            ? (answer) => {
                send('continue', answer);
              }
            : null
        }
      />
      {note === null ? null : (
        <NoteBox
          note={note}
          onNote={setNote}
          {...(asks ? { label: 'Your answer', focus: false } : {})}
        />
      )}
      <div className="mt-auto flex flex-col gap-2">
        <SecondaryActions
          actions={[
            ...(step === 'continue' && note === null
              ? [
                  {
                    label: 'Add a note',
                    onClick: () => {
                      setNote('');
                    },
                  },
                ]
              : []),
            ...(resolve && step !== 'resolve'
              ? [
                  {
                    label: 'Resolve',
                    onClick: () => {
                      send('resolve');
                    },
                  },
                ]
              : []),
            {
              label: 'Details',
              onClick: () => {
                onOpen(run.id);
              },
            },
            { label: 'Skip', onClick: onSkip },
          ]}
        />
        {step === null ? null : (
          <Button
            className={cn(TAP, 'h-14 w-full text-base')}
            onClick={() => {
              send(step);
            }}
          >
            {answered ? 'Continue with answer' : QUICK_LABELS[step]}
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
  onOpen,
}: {
  readonly runs: readonly RunRecord[];
  readonly canAct: boolean;
  readonly onStep: HoldStep;
  readonly onOpen: (id: string) => void;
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
      onOpen={onOpen}
      onSkip={() => {
        setSkipped((count) => count + 1);
      }}
    />
  );
};
