import {
  filterByProject,
  filterRuns,
  groupByBatch,
  needsAttention,
  railOrder,
  type RunRecord,
} from '#/run-view';
import type { Snapshot, ViewState } from './types.ts';

type Selection = Pick<ViewState, 'runs' | 'project' | 'tab' | 'query'>;

export const projectRuns = (state: Pick<ViewState, 'runs' | 'project'>): readonly RunRecord[] =>
  filterByProject(state.runs, state.project);

// The runs on the chosen project and tab, newest batch first.
export const visibleRuns = (state: Selection): readonly RunRecord[] =>
  groupByBatch(filterRuns(projectRuns(state), { tab: state.tab, query: state.query })).flatMap(
    (batch) => batch.runs,
  );

// Every project in the rail's order, after the entry for all of them.
export const projectList = (state: Pick<ViewState, 'runs' | 'now'>): readonly (string | null)[] => [
  null,
  ...railOrder({ runs: state.runs, now: state.now, pins: [] }),
];

export const selectedRun = (state: Selection & Pick<ViewState, 'runId'>): RunRecord | null =>
  visibleRuns(state).find((run) => run.id === state.runId) ?? null;

export const initialState = ({
  snapshot,
  width,
}: {
  readonly snapshot: Snapshot;
  readonly width: number;
}): ViewState => {
  const tab = snapshot.runs.some(needsAttention) ? 'attention' : 'all';
  const base = { ...snapshot, width, project: null, tab, query: '' } as const;
  return {
    ...base,
    runId: visibleRuns(base)[0]?.id ?? null,
    focus: 'runs',
    overlay: null,
    open: false,
    quit: false,
    log: null,
    follow: false,
    logTop: 0,
    note: '',
    pending: null,
    notice: null,
  };
};
