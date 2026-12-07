import { SECTION_LIMIT, WITHHELD } from './constants.ts';
import { safeText } from './safe-text.ts';

const token = ['ghp', 'a'.repeat(36)].join('_');

describe('safeText', () => {
  it('keeps plain text', () => {
    expect(safeText({ text: 'Chose a map.', secrets: [] })).toBe('Chose a map.');
  });

  it('withholds a line that looks like a secret, and keeps the rest', () => {
    expect(safeText({ text: `ok\nused ${token}\nfine`, secrets: [] })).toBe(
      `ok\n${WITHHELD}\nfine`,
    );
  });

  it('withholds a line holding a known secret value', () => {
    expect(safeText({ text: 'key is hunter2hunter2', secrets: ['hunter2hunter2'] })).toBe(WITHHELD);
  });

  it('trims long text to the section limit', () => {
    const text = safeText({ text: 'x'.repeat(SECTION_LIMIT * 2), secrets: [] });

    expect(text.length).toBeLessThanOrEqual(SECTION_LIMIT);
    expect(text).toMatch(/\(trimmed\)$/);
  });

  it('keeps backticks from closing a code block', () => {
    expect(safeText({ text: '```', secrets: [] })).toBe('ʼʼʼ');
  });
});
