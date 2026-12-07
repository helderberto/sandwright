import { formatBatchStart } from './batch-start';

const now = Date.parse('2026-12-07T16:30:00.000Z');

const format = (iso: string, timeZone = 'UTC') => formatBatchStart({ iso, now, timeZone });

describe('formatBatchStart', () => {
  it('says Today for the same day', () => {
    expect(format('2026-12-07T16:16:00.000Z')).toBe('Today 16:16');
  });

  it('says Yesterday for the day before', () => {
    expect(format('2026-12-06T21:52:00.000Z')).toBe('Yesterday 21:52');
  });

  it('names the date for anything older', () => {
    expect(format('2026-12-05T19:05:00.000Z')).toBe('Dec 5, 19:05');
  });

  it('puts the last minute before midnight on the day before', () => {
    expect(format('2026-12-06T23:59:00.000Z')).toBe('Yesterday 23:59');
  });

  it('puts midnight on the new day', () => {
    expect(format('2026-12-07T00:00:00.000Z')).toBe('Today 00:00');
  });

  it('puts the first minute of yesterday on yesterday', () => {
    expect(format('2026-12-06T00:00:00.000Z')).toBe('Yesterday 00:00');
  });

  it('puts the last minute before yesterday on the date', () => {
    expect(format('2026-12-05T23:59:00.000Z')).toBe('Dec 5, 23:59');
  });

  it('counts days in the given time zone', () => {
    expect(format('2026-12-07T01:30:00.000Z', 'America/Sao_Paulo')).toBe('Yesterday 22:30');
  });

  it('crosses a month boundary', () => {
    expect(
      formatBatchStart({
        iso: '2026-11-30T12:00:00.000Z',
        now: Date.parse('2026-12-01T10:00:00.000Z'),
        timeZone: 'UTC',
      }),
    ).toBe('Yesterday 12:00');
  });
});
