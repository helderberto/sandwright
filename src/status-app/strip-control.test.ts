import { stripControl } from './strip-control.ts';

const ESC = '\u001B';
const BEL = '\u0007';

describe('stripControl', () => {
  it('keeps plain text', () => {
    expect(stripControl('Fix the sort ✓')).toBe('Fix the sort ✓');
  });

  it('drops colour and cursor moves', () => {
    expect(stripControl(`${ESC}[31mred${ESC}[0m ${ESC}[2J${ESC}[1;1Hhome`)).toBe('red home');
  });

  it('drops a title change and a hyperlink', () => {
    expect(
      stripControl(`${ESC}]0;pwned${BEL}${ESC}]8;;https://x.test${ESC}\\link${ESC}]8;;${ESC}\\`),
    ).toBe('link');
  });

  it('drops bare control characters, so a line cannot rewrite itself', () => {
    expect(stripControl(`safe\rfake\bx${ESC}c`)).toBe('safefakex');
  });

  it('turns newlines and tabs into spaces, so the text stays on its row', () => {
    expect(stripControl('one\ntwo\tthree')).toBe('one two three');
  });
});
