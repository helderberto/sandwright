import { runRecord } from '#/test-support';

import { viewRuns } from './view-runs.ts';

const alive = () => true;

describe('viewRuns', () => {
  it('triages the records as the dashboard does', () => {
    const first = runRecord({ id: 'a', status: 'failed', queuedAt: '2026-12-05T09:00:00.000Z' });
    const second = runRecord({ id: 'b', status: 'failed', queuedAt: '2026-12-05T10:00:00.000Z' });

    const runs = viewRuns({ records: [first, second], isAlive: alive });

    expect(runs.map(({ id, triage }) => [id, triage.attention])).toEqual([
      ['a', false],
      ['b', true],
    ]);
  });

  it('gives each run what it allows now', () => {
    const [run] = viewRuns({
      records: [runRecord({ status: 'running', finishedAt: null })],
      isAlive: alive,
    });

    expect(run?.allowedActions).toEqual(['stop', 'stopBatch']);
  });
});
