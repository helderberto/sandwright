import { isUsageStale, usageText } from './plan-usage';

const usage = {
  recordedAt: '2026-12-07T14:48:00.000Z',
  fiveHour: { usedPercentage: 62.4, resetsAt: '2026-12-07T18:00:00.000Z' },
  sevenDay: { usedPercentage: 30, resetsAt: '2026-12-14T09:00:00.000Z' },
};

describe('usageText', () => {
  it('gives each window with its reset: a clock for 5h, a weekday for the week', () => {
    expect(usageText(usage, 'UTC')).toBe('5h: 62%, resets 18:00 · week: 30%, resets Mon');
  });

  it('leaves out a missing window', () => {
    expect(usageText({ ...usage, fiveHour: null }, 'UTC')).toBe('week: 30%, resets Mon');
    expect(usageText({ ...usage, sevenDay: null }, 'UTC')).toBe('5h: 62%, resets 18:00');
  });
});

describe('isUsageStale', () => {
  it('is stale once older than an hour', () => {
    const now = Date.parse('2026-12-07T15:00:00.000Z');
    expect(isUsageStale(usage, now)).toBe(false);
    expect(isUsageStale(usage, now + 60 * 60_000)).toBe(true);
  });
});
