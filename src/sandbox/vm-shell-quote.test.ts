import { quote } from './vm-shell-quote.ts';

describe('quote', () => {
  it('wraps a plain word in single quotes', () => {
    expect(quote('abc')).toBe("'abc'");
  });

  it('closes and reopens the quotes around a single quote', () => {
    expect(quote("it's")).toBe(`'it'\\''s'`);
  });

  it('leaves a dollar, a backtick and a newline inside the quotes', () => {
    expect(quote('$HOME `x`\n')).toBe("'$HOME `x`\n'");
  });
});
