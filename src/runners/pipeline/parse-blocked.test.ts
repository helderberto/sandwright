import { NO_REASON, parseBlocked } from './parse-blocked.ts';

describe('parseBlocked', () => {
  it('reads the reason after the last <blocked>', () => {
    const stdout = 'Tried twice.\n<blocked> npm test fails on main too. Fix main first.\n';

    expect(parseBlocked(stdout)).toBe('npm test fails on main too. Fix main first.');
  });

  it('stops at a closing tag, and joins the reason onto one line', () => {
    expect(parseBlocked('<blocked>Needs a\ndecision.</blocked> Bye.')).toBe('Needs a decision.');
  });

  it('keeps the last reason when the agent printed more than one', () => {
    expect(parseBlocked('<blocked>first\n<blocked>second')).toBe('second');
  });

  it('says no reason was given for an empty one', () => {
    expect(parseBlocked('<blocked>  ')).toBe(NO_REASON);
  });

  it('cuts a long reason short', () => {
    expect(parseBlocked(`<blocked>${'a'.repeat(2000)}`)).toHaveLength(500);
  });
});
