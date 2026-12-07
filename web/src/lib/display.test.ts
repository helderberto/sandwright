import { DEFAULT_DISPLAY, formatTime, parseDisplay, serializeDisplay } from './display';

describe('parseDisplay', () => {
  it('reads back what was serialized', () => {
    const display = { density: 'compact', times: 'absolute', collapseFinished: true } as const;

    expect(parseDisplay(serializeDisplay(display))).toEqual(display);
  });

  it.each([null, '', '{ not json', '[]', '"compact"'])('gives the defaults for %j', (value) => {
    expect(parseDisplay(value)).toEqual(DEFAULT_DISPLAY);
  });

  it('keeps the known fields and defaults the rest', () => {
    expect(parseDisplay('{"density":"compact","times":"weekly","collapseFinished":"yes"}')).toEqual(
      { ...DEFAULT_DISPLAY, density: 'compact' },
    );
  });
});

describe('formatTime', () => {
  const now = Date.parse('2026-12-07T10:05:00.000Z');
  const iso = '2026-12-07T10:00:00.000Z';

  it('says how long ago when relative', () => {
    expect(formatTime({ iso, now, times: 'relative' })).toBe('5m ago');
  });

  it('gives the date and time when absolute', () => {
    expect(formatTime({ iso, now, times: 'absolute' })).toBe(
      new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }),
    );
  });
});
