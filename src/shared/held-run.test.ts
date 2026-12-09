import { isHeld } from './held-run.ts';

describe('isHeld', () => {
  it('holds a done run that was not published', () => {
    expect(isHeld({ status: 'done', error: 'Not published: it changes .github/' })).toBe(true);
  });

  it.each([
    ['a done run without an error', { status: 'done', error: null }],
    ['a done run with another error', { status: 'done', error: 'Not merged: conflicts' }],
    ['a failed run', { status: 'failed', error: 'Not published: push denied' }],
  ] as const)('does not hold %s', (_name, run) => {
    expect(isHeld(run)).toBe(false);
  });
});
