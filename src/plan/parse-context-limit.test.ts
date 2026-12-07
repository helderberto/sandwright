import { parseContextLimit } from './parse-context-limit.ts';

describe('parseContextLimit', () => {
  it.each([
    [200000, { tokens: 200000 }],
    ['200000', { tokens: 200000 }],
    ['70%', { percent: 70 }],
    ['100%', { percent: 100 }],
    ['12.5%', { percent: 12.5 }],
  ])('reads %j', (value, limit) => {
    expect(parseContextLimit({ label: 'contextLimit', value })).toEqual(limit);
  });

  it.each([0, -5, 1.5, '0', '-1', '0%', '-10%', '101%', '70 %', 'half', true, null])(
    'refuses %j',
    (value) => {
      expect(() => parseContextLimit({ label: 'contextLimit', value })).toThrow(
        'contextLimit must be a token count, such as 200000, or a share of the window up to 100%, such as 70%',
      );
    },
  );
});
