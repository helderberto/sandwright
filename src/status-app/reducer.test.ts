import { makeRun, triaged } from '#/test-support';

import { reduce } from './reducer.ts';
import { initialState } from './select.ts';
import type { ViewEvent, ViewState } from './types.ts';

const NOW = Date.parse('2026-01-10T12:00:00.000Z');
const API = '/code/api';
const APP = '/code/app';

const run = (id: string, overrides: Parameters<typeof makeRun>[0] = {}) =>
  makeRun({
    id,
    batchId: id,
    repo: APP,
    queuedAt: `2026-01-10T0${id.length}:00:00.000Z`,
    ...overrides,
  });

// Newest first: c, bb, a... the longer the id, the later it was queued.
const a = run('a', { status: 'done' });
const bb = run('bb', { status: 'running', finishedAt: null });
const ccc = run('ccc', { status: 'failed', repo: API });
const runs = triaged([a, bb, ccc]);

const start = (overrides: Partial<ViewState> = {}): ViewState => ({
  ...initialState({ snapshot: { runs, maxAgents: 2, now: NOW }, width: 120 }),
  tab: 'all',
  runId: 'ccc',
  ...overrides,
});

const key = (name: string): ViewEvent => ({ type: 'key', name });

const press = (state: ViewState, names: readonly string[]) =>
  names.reduce((next, name) => reduce(next, key(name)), state);

describe('reduce: moving', () => {
  it('moves down and up the runs with j and k, or the arrows', () => {
    expect(press(start(), ['j']).runId).toBe('bb');
    expect(press(start(), ['down', 'down']).runId).toBe('a');
    expect(press(start(), ['j', 'k']).runId).toBe('ccc');
    expect(press(start(), ['j', 'up']).runId).toBe('ccc');
  });

  it('stops at either end', () => {
    expect(press(start(), ['k']).runId).toBe('ccc');
    expect(press(start(), ['j', 'j', 'j', 'j']).runId).toBe('a');
  });

  it('stays put with no runs', () => {
    const empty = start({ runs: [], runId: null });

    expect(press(empty, ['j']).runId).toBeNull();
  });
});

describe('reduce: panes', () => {
  it('switches the focus between projects and runs with tab', () => {
    expect(press(start(), ['tab']).focus).toBe('projects');
    expect(press(start(), ['tab', 'tab']).focus).toBe('runs');
  });

  it('picks a project as j and k move over the projects pane', () => {
    const state = press(start(), ['tab', 'j']);

    expect(state.project).toBe(API);
    expect(state.runId).toBe('ccc');
    expect(press(state, ['j']).project).toBe(APP);
    expect(press(state, ['j']).runId).toBe('bb');
    expect(press(state, ['k']).project).toBeNull();
  });

  it('moves to the runs on enter in the projects pane', () => {
    expect(press(start(), ['tab', 'enter']).focus).toBe('runs');
  });

  it('opens the selected run on enter, and closes it on esc', () => {
    expect(press(start(), ['enter']).open).toBe(true);
    expect(press(start(), ['enter', 'escape']).open).toBe(false);
  });

  it('opens nothing without a run', () => {
    expect(press(start({ runs: [], runId: null }), ['enter']).open).toBe(false);
  });
});

describe('reduce: tabs', () => {
  it('switches tabs with 1 to 4, keeping the selected run when it is there', () => {
    expect(press(start({ runId: 'bb' }), ['2'])).toMatchObject({ tab: 'running', runId: 'bb' });
    expect(press(start(), ['3'])).toMatchObject({ tab: 'finished', runId: 'ccc' });
    expect(press(start(), ['4'])).toMatchObject({ tab: 'attention', runId: 'ccc' });
    expect(press(start({ tab: 'running' }), ['1']).tab).toBe('all');
  });

  it('selects the first run on the tab when the selected one is not on it', () => {
    expect(press(start(), ['2']).runId).toBe('bb');
  });
});

describe('reduce: search', () => {
  it('opens on /, filters as you type, and keeps the query on enter', () => {
    const typed = press(start(), ['/', 'a', 'p', 'i']);

    expect(typed).toMatchObject({ overlay: 'search', query: 'api', runId: 'ccc' });
    expect(press(typed, ['enter'])).toMatchObject({ overlay: null, query: 'api' });
  });

  it('takes q and j as text while searching', () => {
    expect(press(start(), ['/', 'q', 'j'])).toMatchObject({ query: 'qj', quit: false });
  });

  it('erases with backspace and clears on esc', () => {
    expect(press(start(), ['/', 'a', 'b', 'backspace']).query).toBe('a');
    expect(press(start(), ['/', 'a', 'escape'])).toMatchObject({ overlay: null, query: '' });
  });

  it('selects the first match as the query narrows', () => {
    expect(press(start(), ['/', 'a', 'p', 'p']).runId).toBe('bb');
  });
});

describe('reduce: help and quit', () => {
  it('toggles help with ?, and closes it on esc', () => {
    expect(press(start(), ['?']).overlay).toBe('help');
    expect(press(start(), ['?', '?']).overlay).toBeNull();
    expect(press(start(), ['?', 'escape']).overlay).toBeNull();
  });

  it('ignores the pane keys under the help', () => {
    expect(press(start(), ['?', 'j']).runId).toBe('ccc');
  });

  it('quits on q, from the help too', () => {
    expect(press(start(), ['q']).quit).toBe(true);
    expect(press(start(), ['?', 'q']).quit).toBe(true);
  });

  it('ignores a key with no binding', () => {
    expect(press(start(), ['z'])).toEqual(start());
  });
});

describe('reduce: narrow', () => {
  const narrow = () => start({ width: 80 });

  it('opens the project picker on p, moves with j and k, and closes on enter', () => {
    const picked = press(narrow(), ['p', 'j']);

    expect(picked).toMatchObject({ overlay: 'picker', project: API });
    expect(press(picked, ['enter'])).toMatchObject({ overlay: null, project: API });
    expect(press(picked, ['escape']).overlay).toBeNull();
  });

  it('does nothing on p in a wide terminal, nor on tab in a narrow one', () => {
    expect(press(start(), ['p']).overlay).toBeNull();
    expect(press(narrow(), ['tab']).focus).toBe('runs');
  });

  it('moves the focus to the runs when the terminal narrows', () => {
    const state = reduce(press(start(), ['tab']), { type: 'resize', width: 80 });

    expect(state).toMatchObject({ width: 80, focus: 'runs' });
  });
});

describe('reduce: tick', () => {
  const tick = (state: ViewState, next: readonly ReturnType<typeof run>[]) =>
    reduce(state, { type: 'tick', snapshot: { runs: triaged(next), maxAgents: 3, now: NOW + 1 } });

  it('takes the new runs, time and cap', () => {
    const state = tick(start(), [a, bb, ccc]);

    expect(state).toMatchObject({ maxAgents: 3, now: NOW + 1, runId: 'ccc' });
  });

  it('keeps the selected run when a run is added above it', () => {
    const dddd = run('dddd', { status: 'queued' });

    expect(tick(start({ runId: 'bb' }), [a, bb, ccc, dddd]).runId).toBe('bb');
  });

  it('selects the run in its place when the selected run is removed', () => {
    expect(tick(start({ runId: 'bb' }), [a, ccc]).runId).toBe('a');
    expect(tick(start({ runId: 'a' }), [bb, ccc]).runId).toBe('bb');
  });

  it('shows a changed run as it is now, and drops it from a tab it left', () => {
    const finished = { ...bb, status: 'done' as const };
    const state = tick(start({ tab: 'running', runId: 'bb' }), [a, finished, ccc]);

    expect(state.runs.find(({ id }) => id === 'bb')?.status).toBe('done');
    expect(state.runId).toBeNull();
  });

  it('goes back to all projects when the chosen one has no runs left', () => {
    expect(tick(start({ project: API }), [a, bb]).project).toBeNull();
  });
});
