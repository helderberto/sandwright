import { makeRun, triaged } from '#/test-support';

import { RUN_ROWS } from './constants.ts';
import { rowWindow, tabsText } from './runs-pane.ts';
import { initialState } from './select.ts';

describe('tabsText', () => {
  it('counts each tab and brackets the chosen one', () => {
    const runs = triaged([
      makeRun({ id: 'a', status: 'running', finishedAt: null }),
      makeRun({ id: 'b', status: 'failed', repo: '/code/api' }),
    ]);
    const state = initialState({ snapshot: { runs, maxAgents: null, now: 0 }, width: 120 });

    expect(tabsText(state)).toBe(' 1 All 2   2 Running 1   3 Finished 1  [4 Needs attention 1]');
  });
});

describe('rowWindow', () => {
  const runs = Array.from({ length: 40 }, (_, i) => makeRun({ id: `run-${i}` }));

  it('starts at the top while the selected run is near it', () => {
    expect(rowWindow({ runs, runId: 'run-2' })[0]?.id).toBe('run-0');
  });

  it('keeps the selected run in the middle further down', () => {
    const shown = rowWindow({ runs, runId: 'run-20' });

    expect(shown).toHaveLength(RUN_ROWS);
    expect(shown[Math.floor(RUN_ROWS / 2)]?.id).toBe('run-20');
  });

  it('ends at the bottom for the last run', () => {
    expect(rowWindow({ runs, runId: 'run-39' }).at(-1)?.id).toBe('run-39');
  });
});
