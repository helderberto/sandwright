import {
  DEFAULT_DISPLAY,
  formatStamp,
  formatTime,
  parseDisplay,
  serializeDisplay,
} from './display';

describe('parseDisplay', () => {
  it('reads back what was serialized', () => {
    const display = {
      density: 'compact',
      width: 'compact',
      textSize: 'large',
      times: 'absolute',
      collapseFinished: true,
      utc: true,
    } as const;

    expect(parseDisplay(serializeDisplay(display))).toEqual(display);
  });

  it.each([null, '', '{ not json', '[]', '"compact"'])('gives the defaults for %j', (value) => {
    expect(parseDisplay(value)).toEqual(DEFAULT_DISPLAY);
  });

  it('starts at the default text size', () => {
    expect(DEFAULT_DISPLAY.textSize).toBe('default');
    expect(parseDisplay('{"textSize":"huge"}').textSize).toBe('default');
  });

  it('starts wide', () => {
    expect(DEFAULT_DISPLAY.width).toBe('wide');
    expect(parseDisplay('{"width":"huge"}').width).toBe('wide');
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

  it('gives the date and time in UTC when asked', () => {
    expect(formatTime({ iso, now, times: 'absolute', utc: true })).toBe('Dec 7, 2026, 10:00 AM');
  });
});

describe('formatStamp', () => {
  it('reads the same in UTC whatever the browser zone', () => {
    expect(formatStamp({ iso: '2026-12-07T23:30:05.000Z', utc: true })).toBe('Dec 7, 23:30:05');
  });
});
