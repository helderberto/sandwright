import { parseDuration } from './parse-values.ts';

describe('parseDuration', () => {
  it('reads hours, minutes and seconds', () => {
    expect(parseDuration('2h')).toBe(2 * 60 * 60 * 1000);
    expect(parseDuration('30m')).toBe(30 * 60 * 1000);
    expect(parseDuration('90s')).toBe(90 * 1000);
  });

  it('rejects anything else', () => {
    expect(() => parseDuration('2 hours')).toThrow('Invalid duration');
  });
});
