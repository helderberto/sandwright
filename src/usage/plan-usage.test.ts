import { planUsageFrom } from './plan-usage.ts';

const now = new Date('2026-12-07T15:00:00.000Z');

const statusInput = {
  session_id: 'abc',
  transcript_path: '/home/me/.claude/projects/x.jsonl',
  model: { id: 'claude-opus-5-5' },
  rate_limits: {
    five_hour: { used_percentage: 62.4, resets_at: 1796666400 },
    seven_day: { used_percentage: 30, resets_at: 1797238800 },
  },
};

describe('planUsageFrom', () => {
  it('keeps only the windows, with ISO reset times and when they were recorded', () => {
    expect(planUsageFrom({ input: statusInput, now })).toEqual({
      recordedAt: '2026-12-07T15:00:00.000Z',
      fiveHour: { usedPercentage: 62.4, resetsAt: '2026-12-07T18:00:00.000Z' },
      sevenDay: { usedPercentage: 30, resetsAt: '2026-12-14T09:00:00.000Z' },
    });
  });

  it('leaves a missing or malformed window null', () => {
    const input = {
      rate_limits: {
        five_hour: { used_percentage: 62.4, resets_at: 1796666400 },
        seven_day: { used_percentage: '30' },
      },
    };
    expect(planUsageFrom({ input, now })).toMatchObject({
      fiveHour: { usedPercentage: 62.4 },
      sevenDay: null,
    });
  });

  it.each([
    ['no rate limits', { session_id: 'abc' }],
    ['no window', { rate_limits: {} }],
    ['not an object', 'text'],
    ['null', null],
  ])('gives null with %s', (_, input) => {
    expect(planUsageFrom({ input, now })).toBeNull();
  });
});
