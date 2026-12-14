import { nextOccurrence, parseEvery, previousOccurrence } from './cron.ts';

const at = (text: string) => new Date(text);

describe('parseEvery', () => {
  it.each(['daily', 'weekly', '*/15 * * * *', '0 9 * * 1-5', '30 2 1,15 * *'])(
    'accepts %s',
    (every) => {
      expect(() => parseEvery(every)).not.toThrow();
    },
  );

  it.each([
    'hourly',
    '* * * *',
    '61 * * * *',
    '* 25 * * *',
    'a b c d e',
    '*/0 * * * *',
    '5-1 * * * *',
  ])('refuses %s', (every) => {
    expect(() => parseEvery(every)).toThrow(/every/);
  });
});

describe('previousOccurrence', () => {
  it('daily is the last local midnight', () => {
    expect(previousOccurrence({ every: 'daily', now: at('2026-03-11T15:20:00') })).toEqual(
      at('2026-03-11T00:00:00'),
    );
  });

  it('weekly is the last Monday midnight', () => {
    expect(previousOccurrence({ every: 'weekly', now: at('2026-03-11T15:20:00') })).toEqual(
      at('2026-03-09T00:00:00'),
    );
  });

  it('a cron expression is its last matching minute, now included', () => {
    expect(previousOccurrence({ every: '30 9 * * *', now: at('2026-03-11T09:30:40') })).toEqual(
      at('2026-03-11T09:30:00'),
    );
    expect(previousOccurrence({ every: '30 9 * * *', now: at('2026-03-11T09:29:00') })).toEqual(
      at('2026-03-10T09:30:00'),
    );
  });

  it('crosses months', () => {
    expect(previousOccurrence({ every: '0 8 1 * *', now: at('2026-03-11T00:00:00') })).toEqual(
      at('2026-03-01T08:00:00'),
    );
  });
});

describe('nextOccurrence', () => {
  it('daily is the next local midnight', () => {
    expect(nextOccurrence({ every: 'daily', now: at('2026-03-11T15:20:00') })).toEqual(
      at('2026-03-12T00:00:00'),
    );
  });

  it('is strictly after now', () => {
    expect(nextOccurrence({ every: '30 9 * * *', now: at('2026-03-11T09:30:00') })).toEqual(
      at('2026-03-12T09:30:00'),
    );
  });

  it('weekly is the next Monday', () => {
    expect(nextOccurrence({ every: 'weekly', now: at('2026-03-11T15:20:00') })).toEqual(
      at('2026-03-16T00:00:00'),
    );
  });

  it('steps by minutes', () => {
    expect(nextOccurrence({ every: '*/15 * * * *', now: at('2026-03-11T10:07:00') })).toEqual(
      at('2026-03-11T10:15:00'),
    );
  });
});
