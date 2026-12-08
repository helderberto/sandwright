import { makeRun, triaged } from '#/test-support';

import { reduce } from './reducer.ts';
import { initialState } from './select.ts';
import type { ViewEvent, ViewState } from './types.ts';

const NOW = Date.parse('2026-01-10T12:00:00.000Z');

const run = (id: string, overrides: Parameters<typeof makeRun>[0] = {}) =>
  makeRun({
    id,
    batchId: id,
    name: `task-${id}`,
    brief: `brief ${id}`,
    queuedAt: `2026-01-10T0${id.length}:00:00.000Z`,
    ...overrides,
  });

// Newest first: dddd, ccc, bb, a.
const a = run('a', { status: 'failed' });
const bb = run('bb', { status: 'done' });
const ccc = run('ccc', { status: 'blocked' });
const dddd = run('dddd', { status: 'running', finishedAt: null });
const runs = triaged([a, bb, ccc, dddd]);

const start = (overrides: Partial<ViewState> = {}): ViewState => ({
  ...initialState({ snapshot: { runs, maxAgents: 2, now: NOW }, width: 120 }),
  tab: 'all',
  runId: 'ccc',
  ...overrides,
});

const key = (name: string): ViewEvent => ({ type: 'key', name });

const press = (state: ViewState, names: readonly string[]) =>
  names.reduce((next, name) => reduce(next, key(name)), state);

describe('reduce: actions', () => {
  it.each([
    ['r', 'retry'],
    ['e', 'resolve'],
    ['s', 'stop'],
  ] as const)('asks for %s on the selected run', (name, action) => {
    expect(press(start(), [name]).pending).toEqual({ action, runId: 'ccc' });
  });

  it('asks for nothing without a run', () => {
    expect(press(start({ runs: [], runId: null }), ['r']).pending).toBeNull();
  });

  it('takes no other action while one is in flight', () => {
    expect(press(start(), ['r', 'e']).pending).toEqual({ action: 'retry', runId: 'ccc' });
  });

  it('acts only from the runs pane', () => {
    expect(press(start(), ['tab', 'r']).pending).toBeNull();
  });

  it('clears the request and shows the result once the action answers', () => {
    const done = reduce(press(start(), ['r']), {
      type: 'acted',
      result: { ok: true, message: 'Retrying ccc.' },
    });

    expect(done).toMatchObject({ pending: null, notice: { kind: 'info', text: 'Retrying ccc.' } });
  });

  it('shows a failed action as an error, and keeps the run where it was', () => {
    const asked = press(start(), ['s']);
    const failed = reduce(asked, {
      type: 'acted',
      result: { ok: false, reason: 'ccc already ended: blocked. Nothing to stop.' },
    });

    expect(failed).toEqual({
      ...asked,
      pending: null,
      notice: { kind: 'error', text: 'ccc already ended: blocked. Nothing to stop.' },
    });
  });

  it('clears the notice on the next key', () => {
    const shown = start({ notice: { kind: 'error', text: 'no' } });

    expect(press(shown, ['j']).notice).toBeNull();
  });
});

describe('reduce: continue', () => {
  it('opens the note prompt on c, without acting yet', () => {
    expect(press(start(), ['c'])).toMatchObject({ overlay: 'note', note: '', pending: null });
  });

  it('continues with the typed note on enter', () => {
    const state = press(start(), ['c', 'f', 'i', 'x', ' ', 'q', 'backspace', 'enter']);

    expect(state).toMatchObject({
      overlay: null,
      pending: { action: 'continue', runId: 'ccc', note: 'fix' },
      quit: false,
    });
  });

  it('continues without a note when none is typed', () => {
    expect(press(start(), ['c', ' ', 'enter']).pending).toEqual({
      action: 'continue',
      runId: 'ccc',
    });
  });

  it('cancels on esc', () => {
    expect(press(start(), ['c', 'a', 'escape'])).toMatchObject({ overlay: null, pending: null });
  });
});

describe('reduce: discard', () => {
  it('asks to confirm on x, and discards only on y', () => {
    const asked = press(start(), ['x']);

    expect(asked).toMatchObject({ overlay: 'confirm', pending: null });
    expect(press(asked, ['y'])).toMatchObject({
      overlay: null,
      pending: { action: 'discard', runId: 'ccc' },
    });
  });

  it('discards nothing on esc or n', () => {
    expect(press(start(), ['x', 'escape'])).toMatchObject({ overlay: null, pending: null });
    expect(press(start(), ['x', 'n'])).toMatchObject({ overlay: null, pending: null });
  });
});

describe('reduce: next', () => {
  it('moves to the next run that needs you, past those that do not', () => {
    expect(press(start({ runId: 'dddd' }), ['n']).runId).toBe('ccc');
    expect(press(start(), ['n']).runId).toBe('a');
  });

  it('wraps around to the first', () => {
    expect(press(start({ runId: 'a' }), ['n']).runId).toBe('ccc');
  });

  it('moves to Needs attention when the next run is not on the tab', () => {
    expect(press(start({ tab: 'running', runId: 'dddd' }), ['n'])).toMatchObject({
      tab: 'attention',
      runId: 'ccc',
    });
  });

  it('says so when nothing else needs you', () => {
    const last = start({ runs: triaged([bb, ccc, dddd]) });

    expect(press(last, ['n'])).toMatchObject({
      runId: 'ccc',
      notice: { kind: 'info', text: 'Nothing else needs you.' },
    });
  });
});
