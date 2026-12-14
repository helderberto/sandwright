import type { ReactNode } from 'react';

import { formatCost } from '#/shared';
import { scoreboard } from '#/scoreboard';

import type { SummaryWindow } from '@/lib/summary-window';
import type { RunRecord } from '@/lib/types';

import { SECTION_LABEL } from './section-label';

interface ScoreboardProps {
  readonly runs: readonly RunRecord[] | null;
  readonly now: number;
  readonly window: SummaryWindow;
}

interface StatProps {
  readonly label: string;
  readonly children: ReactNode;
}

const Stat = ({ label, children }: StatProps) => (
  <span className="flex flex-col">
    <span className="text-xs text-muted-foreground">{label}</span>
    {children}
  </span>
);

// Which agent and model land work, over the summary's window.
export const Scoreboard = ({ runs, now, window }: ScoreboardProps) => {
  const rows = runs === null ? [] : scoreboard({ runs, window, now });
  return rows.length === 0 ? null : (
    <section
      aria-label="Scoreboard"
      className="overflow-hidden rounded-xl border bg-surface shadow-[0_1px_2px_rgb(30_26_23/0.04)]"
    >
      <h2 className={`${SECTION_LABEL} border-b px-4 py-2 sm:px-5`}>Scoreboard</h2>
      <ul className="divide-y">
        {rows.map((row) => (
          <li
            key={`${row.agent}/${row.model}`}
            aria-label={`${row.agent ?? 'unknown agent'} ${row.model}`}
            className="grid grid-cols-2 gap-x-4 gap-y-1 px-4 py-3 text-sm tabular-nums sm:grid-cols-5 sm:px-5"
          >
            <span>{row.agent ?? '–'}</span>
            <span className="break-all">{row.model}</span>
            <Stat label="Merged">
              {`${row.merged} of ${row.finished} (${Math.round(row.mergedRate * 100)}%)`}
            </Stat>
            <Stat label="Cost per merged PR">
              {row.costPerMerged === null ? '–' : formatCost(row.costPerMerged)}
            </Stat>
            <Stat label="Rework passes">{row.reworkPasses}</Stat>
          </li>
        ))}
      </ul>
    </section>
  );
};
