import type { ReactNode } from 'react';

import { COST_LABEL, formatCost, totalCost } from '#/shared';

import { Skeleton } from '@/components/ui/skeleton';
import type { SummaryWindowChoice } from '@/hooks/use-summary-window';
import { formatDuration, runDuration } from '#/run-view';
import { attentionBreakdown } from '#/run-view';
import {
  formatRate,
  runsInWindow,
  summarizeWindow,
  type SummaryWindow,
} from '@/lib/summary-window';
import { tileValues } from '@/lib/tile-values';
import type { RunRecord, RunStatus } from '@/lib/types';
import { cn } from '@/lib/utils';

import { AnimatedCount } from './animated-count';
import { StatusMark } from './status-badge';
import { STATUS_STYLES } from './status';
import { SummaryWindowPicker } from './summary-window-picker';
import { SECTION_LABEL } from './section-label';

interface Cell {
  readonly label: string;
  readonly status: RunStatus;
  readonly value: number | string;
  readonly quiet: boolean;
  readonly detail: string;
}

interface WindowedRuns {
  readonly runs: readonly RunRecord[];
  readonly window: SummaryWindow;
  readonly now: number;
}

const longestRunning = (runs: readonly RunRecord[], now: number): string => {
  const longest = Math.max(
    0,
    ...runs.filter((run) => run.status === 'running').map((run) => runDuration(run, now) ?? 0),
  );
  return longest > 0 ? `longest ${formatDuration(longest)}` : 'nothing in flight';
};

const cellsFor = ({ runs, window, now }: WindowedRuns): readonly Cell[] => {
  const summary = summarizeWindow({ runs, window, now });
  const inWindow = runsInWindow({ runs, window, now });
  const { landed } = summary;
  const tiles = tileValues({ runs, window, now });
  return [
    {
      label: 'Running',
      status: 'running',
      value: summary.running,
      quiet: summary.running === 0,
      detail: longestRunning(runs, now),
    },
    {
      label: 'Queued',
      status: 'queued',
      value: summary.queued,
      quiet: summary.queued === 0,
      detail: summary.queued > 0 ? 'waiting for a slot' : 'queue is empty',
    },
    {
      label: 'Needs attention',
      status: 'failed',
      value: summary.attention,
      quiet: summary.attention === 0,
      detail: attentionBreakdown(inWindow) || 'all clear',
    },
    {
      label: 'Landed',
      status: 'done',
      value: formatRate(landed),
      quiet: landed.finished === 0,
      detail: `${landed.merged} merged of ${landed.finished} finished`,
    },
    {
      label: 'First try',
      status: 'done',
      value: tiles.firstTryRate,
      quiet: tiles.firstTryRate === '–',
      detail: 'merged without a second pass',
    },
    {
      label: 'Runs started',
      status: 'queued',
      value: tiles.started,
      quiet: tiles.started === 0,
      detail: 'in this window',
    },
  ];
};

const CostLine = ({ runs, window, now }: WindowedRuns) => {
  const cost = totalCost(runsInWindow({ runs, window, now }));
  return cost === null ? null : (
    <p className="border-t px-4 py-2 text-xs text-muted-foreground tabular-nums sm:px-5">
      {`Cost: ${formatCost(cost)}, ${COST_LABEL}`}
    </p>
  );
};

interface FrameProps {
  readonly choice: SummaryWindowChoice;
  readonly children: ReactNode;
  readonly footer: ReactNode;
}

const Frame = ({ choice, children, footer }: FrameProps) => (
  <section
    aria-label="Summary"
    className="overflow-hidden rounded-xl border bg-surface shadow-[0_1px_2px_rgb(30_26_23/0.04)]"
  >
    <div className="flex items-center justify-between gap-3 border-b px-4 py-2 sm:px-5">
      <h2 className={SECTION_LABEL}>Counts</h2>
      <SummaryWindowPicker value={choice.value} onChange={choice.change} />
    </div>
    <div className="grid grid-cols-2 lg:grid-cols-6">{children}</div>
    {footer}
  </section>
);

const VALUE = 'text-2xl leading-tight font-semibold tracking-tight';

const CELL =
  'flex flex-col gap-1 border-border p-4 sm:p-5 [&:nth-child(odd)]:border-r [&:nth-child(-n+4)]:border-b lg:border-r lg:last:border-r-0 lg:[&:nth-child(-n+4)]:border-b-0';

const Counts = ({ runs, window, now }: WindowedRuns) => (
  <>
    {cellsFor({ runs, window, now }).map((cell) => {
      const style = STATUS_STYLES[cell.status];
      const { quiet } = cell;
      return (
        <div
          key={cell.label}
          role="group"
          aria-label={cell.label}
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
          {typeof cell.value === 'number' ? (
            <AnimatedCount
              value={cell.value}
              className={cn(VALUE, quiet && 'text-muted-foreground')}
            />
          ) : (
            <span className={cn(VALUE, 'tabular-nums', quiet && 'text-muted-foreground')}>
              {cell.value}
            </span>
          )}
          <span className="text-xs text-pretty text-muted-foreground">{cell.detail}</span>
        </div>
      );
    })}
  </>
);

const SummarySkeleton = () => (
  <>
    {['a', 'b', 'c', 'd', 'e', 'f'].map((key) => (
      <div key={key} className={CELL}>
        <Skeleton className="h-4 w-20" />
        <Skeleton className="mt-1 h-8 w-10" />
        <Skeleton className="mt-1 h-3 w-24" />
      </div>
    ))}
  </>
);

interface SummaryStripProps {
  readonly runs: readonly RunRecord[] | null;
  readonly now: number;
  readonly choice: SummaryWindowChoice;
}

export const SummaryStrip = ({ runs, now, choice }: SummaryStripProps) => (
  <Frame
    choice={choice}
    footer={runs === null ? null : <CostLine runs={runs} window={choice.value} now={now} />}
  >
    {runs === null ? <SummarySkeleton /> : <Counts runs={runs} window={choice.value} now={now} />}
  </Frame>
);
