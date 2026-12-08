import { runTitle } from '#/run-view';
import { shortRunId } from '#/shared';
import { selectedRun } from './select.ts';
import { stripControl } from './strip-control.ts';
import type { Notice, RunActionName, ViewState } from './types.ts';

const DOING: Readonly<Record<RunActionName, string>> = {
  continue: 'Continuing',
  retry: 'Retrying',
  resolve: 'Resolving',
  stop: 'Stopping',
  discard: 'Discarding',
};

const named = (state: ViewState): string => {
  const run = selectedRun(state);
  return run === null ? '' : `${shortRunId(run.id)} ${stripControl(runTitle(run))}`;
};

const info = (text: string): Notice => ({ kind: 'info', text });

// The line above the keys: a prompt, the action in flight, or what the last one said.
export const promptLine = (state: ViewState): Notice | null => {
  if (state.overlay === 'search') {
    return info(`/${state.query}`);
  }
  if (state.overlay === 'note') {
    return info(`Note for the next pass of ${named(state)}, or none: ${state.note}`);
  }
  if (state.overlay === 'confirm') {
    return info(`Discard ${named(state)}? Its local branch and run record are deleted.`);
  }
  if (state.pending !== null) {
    return info(`${DOING[state.pending.action]} ${shortRunId(state.pending.runId)}…`);
  }
  return state.notice === null
    ? null
    : { kind: state.notice.kind, text: stripControl(state.notice.text) };
};
