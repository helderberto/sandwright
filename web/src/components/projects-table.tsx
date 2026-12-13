import { useState } from 'react';

import { followLink } from '@/hooks/use-page';
import type { WatchState } from '@/lib/machine-types';
import type { ProjectRow } from '@/lib/project-rows';
import { toQuery, DEFAULT_VIEW } from '@/lib/view-state';

import { EmptyPanel } from './empty-panel';
import { OutcomeStrip } from './outcome-strip';
import { BudgetCell, CELL, FailureCell, MUTED, StateCell } from './project-cells';
import { ProjectsHead } from './projects-head';
import { PROJECT_ROW, PROJECTS_FRAME, PROJECTS_TABLE } from './projects-layout';
import { ProjectWatchToggle } from './project-watch-toggle';

const runsHref = (repo: string): string => `/${toQuery({ ...DEFAULT_VIEW, project: repo })}`;

interface RowProps {
  readonly row: ProjectRow;
  readonly now: number;
  readonly token: string | null;
}

interface OptimisticPause {
  readonly paused: boolean;
  readonly state: WatchState;
  readonly lastPoll: string | null;
}

const Row = ({ row, now, token }: RowProps) => {
  // Shown at once after a click, until the next machine check brings the real state.
  const [optimistic, setOptimistic] = useState<OptimisticPause | null>(null);
  const fresh =
    optimistic !== null && optimistic.state === row.state && optimistic.lastPoll === row.lastPoll;
  const state: WatchState = !fresh ? row.state : optimistic.paused ? 'paused' : 'watching';
  return (
    <tr className={PROJECT_ROW}>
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
          onChange={(paused) => {
            setOptimistic({ paused, state: row.state, lastPoll: row.lastPoll });
          }}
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
    <div className={PROJECTS_FRAME}>
      <table className={PROJECTS_TABLE}>
        <ProjectsHead />
        <tbody>
          {rows.map((row) => (
            <Row key={row.id} row={row} now={now} token={token} />
          ))}
        </tbody>
      </table>
    </div>
  );
