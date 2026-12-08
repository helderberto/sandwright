import { needsAttention } from '#/run-view';
import { visibleRuns } from './select.ts';
import type { ActionOutcome, ActionRequest, RunActionName, ViewState } from './types.ts';

const request = ({ state, ask }: { state: ViewState; ask: ActionRequest }): ViewState =>
  state.pending === null ? { ...state, pending: ask } : state;

// Continue and discard ask first: one for a note, the other to confirm.
export const act = ({ state, action }: { state: ViewState; action: RunActionName }): ViewState => {
  if (state.runId === null || state.pending !== null) {
    return state;
  }
  if (action === 'continue') {
    return { ...state, overlay: 'note', note: '' };
  }
  if (action === 'discard') {
    return { ...state, overlay: 'confirm' };
  }
  return request({ state, ask: { action, runId: state.runId } });
};

export const submit = (state: ViewState): ViewState => {
  if (state.runId === null) {
    return { ...state, overlay: null };
  }
  const closed = { ...state, overlay: null, note: '' };
  if (state.overlay === 'confirm') {
    return request({ state: closed, ask: { action: 'discard', runId: state.runId } });
  }
  const note = state.note.trim();
  const ask: ActionRequest = { action: 'continue', runId: state.runId };
  return request({ state: closed, ask: note === '' ? ask : { ...ask, note } });
};

export const acted = ({
  state,
  result,
}: {
  state: ViewState;
  result: ActionOutcome;
}): ViewState => ({
  ...state,
  pending: null,
  notice: result.ok
    ? { kind: 'info', text: result.message }
    : { kind: 'error', text: result.reason },
});

// The next run after the selected one that needs you, wrapping round to the first.
export const next = (state: ViewState): ViewState => {
  const runs = visibleRuns({ ...state, tab: 'all' });
  const index = runs.findIndex((run) => run.id === state.runId);
  const found = [...runs.slice(index + 1), ...runs.slice(0, index + 1)].find(
    (run) => run.id !== state.runId && needsAttention(run),
  );
  if (found === undefined) {
    return { ...state, notice: { kind: 'info', text: 'Nothing else needs you.' } };
  }
  const shown = visibleRuns(state).some((run) => run.id === found.id);
  return { ...state, runId: found.id, tab: shown ? state.tab : 'attention' };
};
