import { dayKey, msUntilNextDay, usedOn } from './daily-budget.ts';

describe('dayKey', () => {
  it('names the local day', () => {
    expect(dayKey(new Date(2026, 11, 6, 23, 59))).toBe('2026-12-06');
    expect(dayKey(new Date(2026, 0, 2, 0, 0))).toBe('2026-01-02');
  });
});

describe('usedOn', () => {
  it("adds up that day's agent time only", () => {
    const usage = [
      { day: '2026-12-05', ms: 5000 },
      { day: '2026-12-06', ms: 1000 },
      { day: '2026-12-06', ms: 2000 },
    ];

    expect(usedOn({ usage, day: '2026-12-06' })).toBe(3000);
  });
});

describe('msUntilNextDay', () => {
  it('counts to the next local midnight', () => {
    expect(msUntilNextDay(new Date(2026, 11, 6, 23, 0))).toBe(60 * 60 * 1000);
  });
});
