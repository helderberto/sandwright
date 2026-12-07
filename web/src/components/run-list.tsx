import { ChevronDownIcon } from 'lucide-react';
import { useState } from 'react';

import { formatTime } from '@/lib/display';
import { isActive, repoName, type Batch } from '@/lib/runs';
import type { RunRecord } from '@/lib/types';
import { cn } from '@/lib/utils';

import { BatchNode } from './branch-graph';
import { useDisplay } from './display-context';
import { ROW_GRID, RunRow } from './run-row';

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;

const batchSummary = (runs: readonly RunRecord[]): string => {
  const repos = [...new Set(runs.map((run) => repoName(run.repo)))];
  const running = runs.filter((run) => run.status === 'running').length;
  return [
    plural(runs.length, 'run'),
    repos.length === 1 ? repos[0] : plural(repos.length, 'repo'),
    running > 0 ? `${running} running` : null,
    runs.some((run) => run.resume !== null) ? 'resumed after restart' : null,
  ]
    .filter((part) => part !== null)
    .join(' · ');
};

const ColumnHeads = () => (
  <div
    className={cn('hidden pr-3 pb-2 pl-12 text-xs font-medium text-muted-foreground', ROW_GRID)}
    aria-hidden="true"
  >
    <span>Run</span>
    <span>Status</span>
    <span>Model</span>
    <span className="text-right">Time</span>
    <span className="text-right">Commits</span>
    <span className="text-center">PR</span>
    <span />
  </div>
);

const BatchGroup = ({
  batch,
  now,
  cursorId,
  onOpen,
}: {
  readonly batch: Batch;
  readonly now: number;
  readonly cursorId: string | null;
  readonly onOpen: (id: string) => void;
}) => {
  const { times, collapseFinished } = useDisplay();
  const finished = batch.runs.every((run) => !isActive(run.status));
  const [collapsed, setCollapsed] = useState(collapseFinished && finished);
  // The selected run's batch always shows, so the keyboard never lands on a hidden row.
  const open = !collapsed || batch.runs.some((run) => run.id === cursorId);
  return (
    <section aria-label={`Batch ${batch.batchId}`} className="animate-in fade-in-0 duration-300">
      <h2 className="flex min-h-9 items-center text-sm">
        <BatchNode />
        <span className="flex min-w-0 flex-1 flex-wrap items-baseline gap-x-2.5 gap-y-0.5 py-1.5 pl-1">
          <span className="font-semibold">Batch</span>
          <span className="font-mono text-xs text-muted-foreground">{batch.batchId}</span>
          <span className="text-xs text-muted-foreground">
            <time dateTime={batch.queuedAt} title={new Date(batch.queuedAt).toLocaleString()}>
              {formatTime({ iso: batch.queuedAt, now, times })}
            </time>
            {' · '}
            {batchSummary(batch.runs)}
          </span>
        </span>
        <button
          type="button"
          className="rounded-md p-1 text-muted-foreground hover:bg-accent"
          aria-expanded={open}
          aria-label={`${open ? 'Collapse' : 'Expand'} batch ${batch.batchId}`}
          onClick={() => {
            setCollapsed(open);
          }}
        >
          <ChevronDownIcon
            className={cn('size-4 transition-transform', open ? null : '-rotate-90')}
            aria-hidden="true"
          />
        </button>
      </h2>
      {open ? (
        <ul>
          {batch.runs.map((run, index) => (
            <RunRow
              key={run.id}
              run={run}
              now={now}
              last={index === batch.runs.length - 1}
              selected={run.id === cursorId}
              onOpen={onOpen}
            />
          ))}
        </ul>
      ) : null}
    </section>
  );
};

export const RunList = ({
  batches,
  now,
  cursorId,
  onOpen,
}: {
  readonly batches: readonly Batch[];
  readonly now: number;
  readonly cursorId: string | null;
  readonly onOpen: (id: string) => void;
}) => (
  <div className="rounded-xl border bg-surface p-2 pt-4 shadow-[0_1px_2px_rgb(30_26_23/0.04)] sm:p-4">
    <ColumnHeads />
    <div className="flex flex-col gap-5 compact:gap-2">
      {batches.map((batch) => (
        <BatchGroup
          key={batch.batchId}
          batch={batch}
          now={now}
          cursorId={cursorId}
          onOpen={onOpen}
        />
      ))}
    </div>
  </div>
);
