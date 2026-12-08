import { worktreePath } from '#/run-view';
import { LOG_ROWS } from './constants.ts';
import { logRows } from './log-rows.ts';
import { selectedRun } from './select.ts';
import type { ViewState } from './types.ts';

const SCROLL_ROWS = LOG_ROWS / 2;

const bottom = (state: ViewState) => Math.max(0, (state.log?.rows.length ?? 0) - LOG_ROWS);

// A log for the selected run. A new run's log opens at its end; following keeps it there.
export const onLog = ({
  state,
  runId,
  lines,
}: {
  readonly state: ViewState;
  readonly runId: string;
  readonly lines: readonly string[];
}): ViewState => {
  const run = selectedRun(state);
  if (run?.id !== runId) {
    return state;
  }
  const after = { ...state, log: { runId, rows: logRows({ lines, worktree: worktreePath(run) }) } };
  const keep = state.log?.runId === runId && !state.follow;
  return keep ? after : { ...after, logTop: bottom(after) };
};

export const toggleFollow = (state: ViewState): ViewState =>
  state.follow ? { ...state, follow: false } : { ...state, follow: true, logTop: bottom(state) };

// Scrolling stops following, so the rows in view stay put as the log grows.
export const scrollLog = ({ state, by }: { state: ViewState; by: number }): ViewState => ({
  ...state,
  follow: false,
  logTop: Math.max(0, Math.min(state.logTop + by * SCROLL_ROWS, bottom(state))),
});
