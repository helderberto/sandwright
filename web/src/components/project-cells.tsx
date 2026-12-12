import { EyeIcon, PauseIcon, SquareIcon, TimerOffIcon } from 'lucide-react';

import { followLink, runPagePath } from '@/hooks/use-page';
import type { WatchState } from '@/lib/machine-types';
import type { ProjectRow } from '@/lib/project-rows';
import { formatDuration, formatRelative } from '#/run-view';

import type { MarkIcon } from './status';

// A shape per state besides its colour, so colour is never the only cue.
const STATES: Readonly<
  Record<WatchState, { readonly label: string; readonly icon: MarkIcon; readonly color: string }>
> = {
  watching: { label: 'watching', icon: EyeIcon, color: 'text-status-done' },
  paused: { label: 'paused', icon: PauseIcon, color: 'text-status-queued' },
  'budget spent': { label: 'budget spent', icon: TimerOffIcon, color: 'text-status-incomplete' },
  'not watching': { label: 'stopped', icon: SquareIcon, color: 'text-status-stopped' },
};

export const CELL = 'px-3 py-2 align-middle';
export const MUTED = 'text-xs text-muted-foreground';

interface StateCellProps {
  readonly row: ProjectRow;
  readonly state: WatchState;
  readonly now: number;
}

export const StateCell = ({ row, state, now }: StateCellProps) => {
  const { label, icon: Icon, color } = STATES[state];
  return (
    <td className={CELL}>
      <span className={`flex items-center gap-1.5 text-sm whitespace-nowrap ${color}`}>
        <Icon className="size-3.5" strokeWidth={2.5} aria-hidden="true" />
        {label}
        {state === 'paused' && row.healthIssue !== undefined ? `, issue #${row.healthIssue}` : ''}
      </span>
      <span className={MUTED}>
        {row.lastPoll === null ? 'never polled' : `polled ${formatRelative(row.lastPoll, now)}`}
      </span>
    </td>
  );
};

interface BudgetCellProps {
  readonly budget: ProjectRow['budget'];
}

export const BudgetCell = ({ budget }: BudgetCellProps) => {
  if (budget === null) {
    return <td className={`${CELL} ${MUTED}`}>no cap</td>;
  }
  const share = Math.min(1, budget.usedMs / budget.capMs);
  return (
    <td className={CELL}>
      <span className="text-sm tabular-nums">{`${formatDuration(budget.usedMs)} of ${formatDuration(budget.capMs)}`}</span>
      <span
        aria-hidden="true"
        className="mt-1 block h-1 w-24 overflow-hidden rounded-full bg-muted"
      >
        <span
          className={`block h-full rounded-full ${share >= 1 ? 'bg-status-failed' : 'bg-status-done'}`}
          style={{ width: `${Math.round(share * 100)}%` }}
        />
      </span>
    </td>
  );
};

interface FailureCellProps {
  readonly row: ProjectRow;
  readonly now: number;
}

export const FailureCell = ({ row, now }: FailureCellProps) => {
  const failure = row.lastFailure;
  if (failure === null) {
    return <td className={`${CELL} ${MUTED}`}>none</td>;
  }
  return (
    <td className={`${CELL} max-w-xs`}>
      <a
        href={runPagePath(failure.runId)}
        onClick={followLink}
        className="block truncate text-sm underline-offset-2 hover:underline"
      >
        {failure.title}
      </a>
      <span className={`block truncate ${MUTED}`} title={failure.reason}>
        {failure.reason}
      </span>
      <span className={MUTED}>{formatRelative(failure.at, now)}</span>
    </td>
  );
};
