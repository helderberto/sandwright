import { makeRun } from '#/test-support';

import { tileValues } from './tile-values';

const now = Date.parse('2026-01-10T12:00:00.000Z');
const pass = {
  number: 1,
  reason: 'first',
  prompt: 'x',
  startedAt: '2026-01-10T10:00:00.000Z',
  endedAt: null,
} as const;
const batch = { merge: true } as never;

describe('tileValues', () => {
  const runs = [
    makeRun({ id: 'a', status: 'running', startedAt: '2026-01-10T11:00:00.000Z' }),
    makeRun({
      id: 'b',
      status: 'done',
      startedAt: '2026-01-10T10:00:00.000Z',
      batch,
      passes: [pass],
    }),
    makeRun({
      id: 'c',
      status: 'done',
      startedAt: '2026-01-10T09:00:00.000Z',
      batch,
      passes: [pass, { ...pass, number: 2 }],
    }),
    makeRun({ id: 'd', status: 'failed', startedAt: '2026-01-10T08:00:00.000Z' }),
    makeRun({ id: 'e', status: 'failed', startedAt: '2026-01-05T08:00:00.000Z' }),
  ];

  it('counts what the window holds', () => {
    expect(tileValues({ runs, window: '24h', now })).toEqual({
      running: 1,
      started: 4,
      attention: 1,
      successRate: '67%',
      firstTryRate: '50%',
    });
  });

  it('widens with the window', () => {
    const values = tileValues({ runs, window: 'all', now });

    expect(values.started).toBe(5);
    expect(values.attention).toBe(2);
    expect(values.successRate).toBe('50%');
  });

  it('shows a dash with nothing finished or merged', () => {
    expect(tileValues({ runs: [], window: '24h', now })).toMatchObject({
      successRate: '–',
      firstTryRate: '–',
    });
  });
});
