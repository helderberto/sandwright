import { act, acted, next, submit } from './act.ts';
import { eventForKey, layoutOf } from './key-map.ts';
import { onLog, scrollLog, toggleFollow } from './log-scroll.ts';
import { projectList, visibleRuns } from './select.ts';
import type { KeyEvent, Snapshot, ViewEvent, ViewState } from './types.ts';

const clamp = ({ index, length }: { index: number; length: number }) =>
  Math.max(0, Math.min(index, length - 1));

// Keeps the selected run when it is still shown, else takes the one in its place.
const reselect = ({ before, after }: { before: ViewState; after: ViewState }): ViewState => {
  const shown = visibleRuns(after);
  if (shown.some((run) => run.id === after.runId)) {
    return after;
  }
  const index = Math.max(
    0,
    visibleRuns(before).findIndex((run) => run.id === before.runId),
  );
  return { ...after, runId: shown[clamp({ index, length: shown.length })]?.id ?? null };
};

const moveRun = ({ state, by }: { state: ViewState; by: number }): ViewState => {
  const shown = visibleRuns(state);
  const index = shown.findIndex((run) => run.id === state.runId);
  const next = shown[clamp({ index: index + by, length: shown.length })];
  return { ...state, runId: next?.id ?? null };
};

const moveProject = ({ state, by }: { state: ViewState; by: number }): ViewState => {
  const projects = projectList(state);
  const index = clamp({ index: projects.indexOf(state.project) + by, length: projects.length });
  return reselect({ before: state, after: { ...state, project: projects[index] ?? null } });
};

const move = ({ state, by }: { state: ViewState; by: number }): ViewState =>
  state.overlay === 'picker' || state.focus === 'projects'
    ? moveProject({ state, by })
    : moveRun({ state, by });

const open = (state: ViewState): ViewState =>
  state.focus === 'projects'
    ? { ...state, focus: 'runs' }
    : { ...state, open: state.runId !== null };

const close = (state: ViewState): ViewState =>
  state.overlay === null ? { ...state, open: false } : { ...state, overlay: null };

const search = ({ state, query }: { state: ViewState; query: string }): ViewState =>
  reselect({ before: state, after: { ...state, query } });

const onKeyEvent = ({ state, event }: { state: ViewState; event: KeyEvent }): ViewState => {
  switch (event.type) {
    case 'move':
      return move({ state, by: event.by });
    case 'open':
      return open(state);
    case 'focus':
      return { ...state, focus: state.focus === 'runs' ? 'projects' : 'runs' };
    case 'tab':
      return reselect({ before: state, after: { ...state, tab: event.tab } });
    case 'search':
      return { ...state, overlay: 'search' };
    case 'erase':
      return state.overlay === 'note'
        ? { ...state, note: state.note.slice(0, -1) }
        : search({ state, query: state.query.slice(0, -1) });
    case 'clearSearch':
      return { ...search({ state, query: '' }), overlay: null };
    case 'help':
      return { ...state, overlay: state.overlay === 'help' ? null : 'help' };
    case 'picker':
      return { ...state, overlay: 'picker' };
    case 'close':
      return close(state);
    case 'follow':
      return toggleFollow(state);
    case 'scroll':
      return scrollLog({ state, by: event.by });
    case 'act':
      return act({ state, action: event.action });
    case 'submit':
      return submit(state);
    case 'next':
      return next(state);
    case 'quit':
      return { ...state, quit: true };
  }
};

const isText = (name: string) => [...name].length === 1;

const typeText = ({ state, text }: { state: ViewState; text: string }): ViewState => {
  if (state.overlay === 'note') {
    return { ...state, note: state.note + text };
  }
  return state.overlay === 'search' ? search({ state, query: state.query + text }) : state;
};

const onKey = ({ state: before, name }: { state: ViewState; name: string }): ViewState => {
  const state = { ...before, notice: null };
  const event = eventForKey({ state, name });
  if (event !== null) {
    return onKeyEvent({ state, event });
  }
  return isText(name) ? typeText({ state, text: name }) : state;
};

const onTick = ({ state, snapshot }: { state: ViewState; snapshot: Snapshot }): ViewState => {
  const after = { ...state, ...snapshot };
  const project = projectList(after).includes(state.project) ? state.project : null;
  return reselect({ before: state, after: { ...after, project } });
};

const onResize = ({ state, width }: { state: ViewState; width: number }): ViewState => ({
  ...state,
  width,
  focus: layoutOf(width) === 'narrow' ? 'runs' : state.focus,
});

// The whole view as a pure function of its state and what happened.
export const reduce = (state: ViewState, event: ViewEvent): ViewState => {
  switch (event.type) {
    case 'key':
      return onKey({ state, name: event.name });
    case 'tick':
      return onTick({ state, snapshot: event.snapshot });
    case 'resize':
      return onResize({ state, width: event.width });
    case 'acted':
      return acted({ state, result: event.result });
    case 'log':
      return onLog({ state, runId: event.runId, lines: event.lines });
    default:
      return onKeyEvent({ state, event });
  }
};
