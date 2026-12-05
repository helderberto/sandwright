import { parseProcessStart } from './process-start.ts';

describe('parseProcessStart', () => {
  it('reads the start time ps prints for lstart, in local time', () => {
    expect(parseProcessStart('Sat Dec  5 09:30:00 2026\n')).toEqual(
      new Date(2026, 11, 5, 9, 30, 0),
    );
  });

  it.each([[''], ['yesterday'], ['   ']])('is null for %j', (text) => {
    expect(parseProcessStart(text)).toBeNull();
  });
});
