import { formatCode, newCode, normalizeCode, openWindow, tryCode } from './pairing-window.ts';

const start = Date.parse('2026-12-07T10:00:00.000Z');
const code = '482913';

describe('newCode', () => {
  it('makes six digits', () => {
    expect(newCode()).toMatch(/^\d{6}$/);
  });
});

describe('formatCode', () => {
  it('splits the code in two groups of three', () => {
    expect(formatCode(code)).toBe('482-913');
  });
});

describe('normalizeCode', () => {
  it.each(['482-913', ' 482 913 ', '482913'])('keeps only the digits of %s', (input) => {
    expect(normalizeCode(input)).toBe(code);
  });
});

describe('openWindow', () => {
  it('stores only a hash of the code, with 5 minutes to use it', () => {
    const window = openWindow({ code, now: start });

    expect(JSON.stringify(window)).not.toContain(code);
    expect(window).toMatchObject({ expiresAt: '2026-12-07T10:05:00.000Z', wrongTries: 0 });
  });
});

describe('tryCode', () => {
  const window = openWindow({ code, now: start });

  it('pairs with the right code, and closes the window so it works once', () => {
    expect(tryCode({ window, code: '482-913', now: start + 1000 })).toEqual({
      outcome: 'paired',
      window: null,
    });
  });

  it('refuses the right code after 5 minutes', () => {
    expect(tryCode({ window, code, now: start + 5 * 60 * 1000 })).toEqual({
      outcome: 'closed',
      window: null,
    });
  });

  it('refuses any code with no window open', () => {
    expect(tryCode({ window: null, code, now: start })).toEqual({
      outcome: 'closed',
      window: null,
    });
  });

  it('counts wrong codes, and closes the window on the fifth', () => {
    const tries = [1, 2, 3, 4, 5].reduce<readonly ReturnType<typeof tryCode>[]>(
      (done) => [
        ...done,
        tryCode({ window: done.at(-1)?.window ?? window, code: '000000', now: start }),
      ],
      [],
    );

    expect(tries.map(({ outcome }) => outcome)).toEqual([
      'wrong',
      'wrong',
      'wrong',
      'wrong',
      'closed',
    ]);
    expect(tries[3]?.window?.wrongTries).toBe(4);
    expect(tries[4]?.window).toBeNull();
  });

  it('counts an empty code as wrong', () => {
    expect(tryCode({ window, code: '', now: start })).toMatchObject({ outcome: 'wrong' });
  });
});
