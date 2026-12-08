import { makeRun, triaged } from '#/test-support';

import { LOG_ROWS } from './constants.ts';
import { reduce } from './reducer.ts';
import { initialState } from './select.ts';
import type { ViewState } from './types.ts';

const NOW = Date.parse('2026-01-10T12:00:00.000Z');

const live = makeRun({ id: 'live', batchId: 'b1', status: 'running', finishedAt: null });
const done = makeRun({ id: 'done', batchId: 'b2', status: 'done' });

const start = (): ViewState => ({
  ...initialState({
    snapshot: { runs: triaged([live, done]), maxAgents: 2, now: NOW },
    width: 120,
  }),
  runId: 'live',
  open: true,
});

const agentLines = (count: number) => [
  'Iteration 1/10',
  ...Array.from({ length: count }, (_, i) => `line ${i}`),
];

const log = (state: ViewState, lines: readonly string[]) =>
  reduce(state, { type: 'log', runId: 'live', lines });

const press = (state: ViewState, names: readonly string[]) =>
  names.reduce((next, name) => reduce(next, { type: 'key', name }), state);

const shown = (state: ViewState) =>
  state.log?.rows.slice(state.logTop, state.logTop + LOG_ROWS) ?? [];

describe('reduce: log', () => {
  it('takes the log of the selected run, showing its end', () => {
    const state = log(start(), agentLines(40));

    expect(state.log?.rows).toHaveLength(42);
    expect(shown(state).at(-1)).toBe('line 39');
  });

  it('ignores the log of a run no longer selected', () => {
    expect(reduce(start(), { type: 'log', runId: 'done', lines: agentLines(3) }).log).toBeNull();
  });

  it('keeps its place as the log grows, without following', () => {
    const state = log(start(), agentLines(40));
    const grown = log(state, agentLines(50));

    expect(shown(grown)).toEqual(shown(state));
  });

  it('shows the new lines while following, on f', () => {
    const state = press(log(start(), agentLines(40)), ['f']);
    const grown = log(state, agentLines(50));

    expect(grown.follow).toBe(true);
    expect(shown(grown).at(-1)).toBe('line 49');
  });

  it('stops following on scrolling back, and stays put as the log grows', () => {
    const following = press(log(start(), agentLines(40)), ['f']);
    const back = press(log(following, agentLines(50)), ['u']);
    const grown = log(back, agentLines(60));

    expect(back.follow).toBe(false);
    expect(shown(back).at(-1)).not.toBe('line 49');
    expect(shown(grown)).toEqual(shown(back));
  });

  it('scrolls down with d, no further than the end', () => {
    const state = log(start(), agentLines(40));
    const top = press(state, ['u', 'u', 'u', 'u', 'u', 'u']);

    expect(top.logTop).toBe(0);
    expect(press(top, ['d']).logTop).toBeGreaterThan(0);
    expect(press(top, ['d', 'd', 'd', 'd', 'd', 'd']).logTop).toBe(state.logTop);
  });

  it('jumps to the end when following starts, and stops on a second f', () => {
    const back = press(log(start(), agentLines(40)), ['u', 'f']);

    expect(shown(back).at(-1)).toBe('line 39');
    expect(press(back, ['f']).follow).toBe(false);
  });

  it('leaves f, u and d unbound until a run is open', () => {
    const closed = { ...log(start(), agentLines(40)), open: false };

    expect(press(closed, ['f', 'u'])).toEqual(closed);
  });
});
