import { ChevronRightIcon } from 'lucide-react';

import { explainError, type CauseStep } from '#/shared';

import { Button } from '@/components/ui/button';
import { inboxSections, type InboxSection } from '@/lib/inbox-sections';
import { TAP } from '@/lib/phone';
import { QUICK_LABELS } from '@/lib/quick-actions';
import { repoName, runTitle } from '#/run-view';
import type { RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

import { StatusBadge } from './status-badge';

type StepAll = (step: CauseStep, ids: readonly string[]) => void;

const askOf = (run: RunRecord): string | null =>
  run.error === null ? null : explainError({ error: run.error, prUrl: run.prUrl }).title;

interface RowProps {
  readonly run: RunRecord;
  readonly onPick: (id: string) => void;
}

const Row = ({ run, onPick }: RowProps) => {
  const ask = askOf(run);
  return (
    <li>
      <button
        type="button"
        className={cn(
          TAP,
          'flex w-full items-center gap-3 px-4 py-3 text-left active:bg-accent focus-visible:outline-2 focus-visible:outline-ring',
        )}
        onClick={() => {
          onPick(run.id);
        }}
      >
        <span className="flex min-w-0 flex-1 flex-col gap-1">
          <span className="font-medium break-words">{runTitle(run)}</span>
          {ask === null ? null : (
            <span className="line-clamp-2 text-sm text-foreground/80">{ask}</span>
          )}
          <span className="flex items-center gap-2 text-xs text-muted-foreground">
            <StatusBadge status={run.status} />
            {repoName(run.repo)}
          </span>
        </span>
        <ChevronRightIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
      </button>
    </li>
  );
};

// A question needs its own answer: only the other sections step all at once.
const bulkOf = (section: InboxSection, canAct: boolean): CauseStep | null =>
  canAct && section.title !== 'Asks you' && section.step !== 'resolve' && section.runs.length > 1
    ? section.step
    : null;

interface SectionProps {
  readonly section: InboxSection;
  readonly canAct: boolean;
  readonly onPick: (id: string) => void;
  readonly onStepAll: StepAll;
}

const Section = ({ section, canAct, onPick, onStepAll }: SectionProps) => {
  const bulk = bulkOf(section, canAct);
  return (
    <section aria-label={section.title} className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2 px-1">
        <h2 className="text-sm font-semibold">
          {section.title}
          <span className="ml-1.5 text-muted-foreground tabular-nums">{section.runs.length}</span>
        </h2>
        {bulk === null ? null : (
          <Button
            variant="ghost"
            size="sm"
            className={TAP}
            onClick={() => {
              onStepAll(
                bulk,
                section.runs.map((run) => run.id),
              );
            }}
          >
            {`${QUICK_LABELS[bulk]} all ${section.runs.length}`}
          </Button>
        )}
      </div>
      <ul className="flex flex-col divide-y overflow-hidden rounded-xl border bg-surface">
        {section.runs.map((run) => (
          <Row key={run.id} run={run} onPick={onPick} />
        ))}
      </ul>
    </section>
  );
};

interface PhoneInboxProps {
  readonly runs: readonly RunRecord[];
  readonly canAct: boolean;
  readonly onPick: (id: string) => void;
  readonly onReview: () => void;
  readonly onStepAll: StepAll;
}

// Needs you on a phone, as an inbox: scan everything, open one, or review them in turn.
export const PhoneInbox = ({ runs, canAct, onPick, onReview, onStepAll }: PhoneInboxProps) => {
  if (runs.length === 0) {
    return <p className="py-10 text-center text-sm text-muted-foreground">Nothing needs you.</p>;
  }
  return (
    <div className="flex flex-col gap-5">
      <Button variant="outline" className={cn(TAP, 'w-full')} onClick={onReview}>
        Review one by one
      </Button>
      {inboxSections(runs).map((section) => (
        <Section
          key={section.title}
          section={section}
          canAct={canAct}
          onPick={onPick}
          onStepAll={onStepAll}
        />
      ))}
    </div>
  );
};
