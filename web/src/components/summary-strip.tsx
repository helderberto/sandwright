import type { ReactNode } from 'react';

import { Skeleton } from '@/components/ui/skeleton';
import { formatDuration, runDuration } from '@/lib/format';
import { attentionBreakdown, summarize, totalCommits } from '@/lib/runs';
import type { RunRecord, RunStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

import { AnimatedCount } from './animated-count';
import { StatusMark } from './status-badge';
import { STATUS_STYLES } from './status';

interface Cell {
  readonly label: string;
  readonly status: RunStatus;
  readonly value: number;
  readonly detail: string;
}

const plural = (count: number, word: string): string => `${count} ${word}${count === 1 ? '' : 's'}`;

const longestRunning = (runs: readonly RunRecord[], now: number): string => {
  const longest = Math.max(
    0,
    ...runs.filter((run) => run.status === 'running').map((run) => runDuration(run, now) ?? 0),
  );
  return longest > 0 ? `longest ${formatDuration(longest)}` : 'nothing in flight';
};

const cellsFor = (runs: readonly RunRecord[], now: number): readonly Cell[] => {
  const summary = summarize(runs);
  return [
    {
      label: 'Running',
      status: 'running',
      value: summary.running,
      detail: longestRunning(runs, now),
    },
    {
      label: 'Queued',
      status: 'queued',
      value: summary.queued,
      detail: summary.queued > 0 ? 'waiting for a slot' : 'queue is empty',
    },
    {
      label: 'Done',
      status: 'done',
      value: summary.done,
      detail: plural(totalCommits(runs.filter((run) => run.status === 'done')), 'commit'),
    },
    {
      label: 'Needs attention',
      status: 'failed',
      value: summary.attention,
      detail: attentionBreakdown(runs) || 'all clear',
    },
  ];
};

const Frame = ({ children }: { readonly children: ReactNode }) => (
  <section
    aria-label="Summary"
    className="grid grid-cols-2 overflow-hidden rounded-xl border bg-surface shadow-[0_1px_2px_rgb(30_26_23/0.04)] lg:grid-cols-4"
  >
    {children}
  </section>
);

const CELL =
  'flex flex-col gap-1 border-border p-4 sm:p-5 [&:nth-child(odd)]:border-r lg:border-r lg:last:border-r-0 [&:nth-child(-n+2)]:border-b lg:[&:nth-child(-n+2)]:border-b-0';

export const SummaryStrip = ({
  runs,
  now,
}: {
  readonly runs: readonly RunRecord[];
  readonly now: number;
}) => (
  <Frame>
    {cellsFor(runs, now).map((cell) => {
      const style = STATUS_STYLES[cell.status];
      const quiet = cell.value === 0;
      return (
        <div
          key={cell.label}
          className={cn(CELL, cell.status === 'failed' && !quiet && 'bg-status-failed/[0.06]')}
        >
          <span
            className={cn(
              'flex items-center gap-1.5 text-sm font-medium',
              style.text,
              quiet && 'text-muted-foreground',
            )}
          >
            <StatusMark status={cell.status} still={quiet} />
            {cell.label}
          </span>
          <AnimatedCount
            value={cell.value}
            className={cn(
              'text-3xl leading-tight font-semibold tracking-tight',
              quiet && 'text-muted-foreground',
            )}
          />
          <span className="text-xs text-pretty text-muted-foreground">{cell.detail}</span>
        </div>
      );
    })}
  </Frame>
);

export const SummarySkeleton = () => (
  <Frame>
    {['a', 'b', 'c', 'd'].map((key) => (
      <div key={key} className={CELL}>
        <Skeleton className="h-4 w-20" />
        <Skeleton className="mt-1 h-8 w-10" />
        <Skeleton className="mt-1 h-3 w-24" />
      </div>
    ))}
  </Frame>
);
