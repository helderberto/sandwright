import { useState } from 'react';

import { followLink } from '@/hooks/use-page';
import type { WatchState } from '@/lib/machine-types';
import type { ProjectRow } from '@/lib/project-rows';
import { toQuery, DEFAULT_VIEW } from '@/lib/view-state';

import { EmptyPanel } from './empty-panel';
import { OutcomeStrip } from './outcome-strip';
import { BudgetCell, CELL, FailureCell, MUTED, StateCell } from './project-cells';
import { ProjectWatchToggle } from './project-watch-toggle';

const HEADINGS = [
  'Project',
  'State',
  'Last 12 runs',
  'Budget today',
  'Open PRs',
  'Last failure',
  '',
];

const runsHref = (repo: string): string => `/${toQuery({ ...DEFAULT_VIEW, project: repo })}`;
interface RowProps {
  readonly row: ProjectRow;
  readonly now: number;
  readonly token: string | null;
}

const Row = ({ row, now, token }: RowProps) => {
  // Shown at once after a click, until the next machine check brings the real state.
  const [paused, setPaused] = useState<boolean | null>(null);
  const state: WatchState = paused === null ? row.state : paused ? 'paused' : 'watching';
  return (
    <tr className="border-t">
      <th scope="row" className={`${CELL} text-left font-medium`}>
        <a
          href={runsHref(row.repo)}
          onClick={followLink}
          title={row.repo}
          className="underline-offset-2 hover:underline"
        >
          {row.name}
        </a>
      </th>
      <StateCell row={row} state={state} now={now} />
      <td className={CELL}>
        {row.strip.length === 0 ? (
          <span className={MUTED}>no runs yet</span>
        ) : (
          <OutcomeStrip outcomes={row.strip} />
        )}
      </td>
      <BudgetCell budget={row.budget} />
      <td className={`${CELL} text-sm tabular-nums`}>{row.openPrs}</td>
      <FailureCell row={row} now={now} />
      <td className={`${CELL} text-right`}>
        <ProjectWatchToggle
          id={row.id}
          name={row.name}
          paused={state === 'paused'}
          token={token}
          onChange={setPaused}
        />
      </td>
    </tr>
  );
};

interface ProjectsTableProps {
  readonly rows: readonly ProjectRow[];
  readonly now: number;
  readonly token: string | null;
}

// Every configured project side by side, the ones needing you first.
export const ProjectsTable = ({ rows, now, token }: ProjectsTableProps) =>
  rows.length === 0 ? (
    <EmptyPanel heading="No projects configured">
      Add a project to the machine file and start sandwright watch.
    </EmptyPanel>
  ) : (
    <div className="overflow-x-auto rounded-xl border bg-surface">
      <table className="w-full min-w-3xl border-collapse">
        <thead>
          <tr className={`text-left ${MUTED}`}>
            {HEADINGS.map((heading) => (
              <th key={heading} scope="col" className="px-3 py-2 font-medium">
                {heading === '' ? <span className="sr-only">Actions</span> : heading}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <Row key={row.id} row={row} now={now} token={token} />
          ))}
        </tbody>
      </table>
    </div>
  );
