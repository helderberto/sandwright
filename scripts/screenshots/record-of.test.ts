import { CLOCK } from './constants.ts';
import { at, recordOf } from './record-of.ts';

const sample = {
  repo: '/work/acme/storefront',
  batchId: '20261207-1400',
  batchSize: 3,
  merge: true,
  issue: 7,
  slug: 'fix-cart',
  title: 'Fix the cart',
  position: 2,
  run: { status: 'failed' as const },
};

describe('at', () => {
  it('counts minutes back from the fixed clock', () => {
    expect(at(0)).toBe(CLOCK);
    expect(at(90)).toBe('2026-12-07T13:30:00.000Z');
  });
});

describe('recordOf', () => {
  it('names the run, its branch and log from the issue and batch', () => {
    expect(recordOf({ logsDir: '/fixture/logs', sample })).toMatchObject({
      id: 'sandwright-7-fix-cart-20261207-1400',
      branch: 'sandwright/7-fix-cart-20261207-1400',
      logPath: '/fixture/logs/sandwright-7-fix-cart-20261207-1400.log',
      issueUrl: 'https://github.com/acme/storefront/issues/7',
      batch: { position: 2, size: 3, merge: true },
    });
  });

  it('lets the sample override any field', () => {
    expect(recordOf({ logsDir: '/fixture/logs', sample }).status).toBe('failed');
  });
});
