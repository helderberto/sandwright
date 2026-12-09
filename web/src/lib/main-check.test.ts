import { mainCheckText } from './main-check';

const PASSED = { passed: true, failed: null, revert: null, held: null } as const;

describe('mainCheckText', () => {
  it('says a pass passed', () => {
    expect(mainCheckText(PASSED)).toBe('passed');
  });

  it('names the failing check and the revert that fixed it', () => {
    expect(
      mainCheckText({ ...PASSED, passed: false, failed: 'npm test', revert: 'https://x/pull/3' }),
    ).toBe('failed npm test, reverted by https://x/pull/3');
  });

  it('says why a revert did not merge', () => {
    expect(
      mainCheckText({
        ...PASSED,
        passed: false,
        failed: 'npm test',
        revert: 'not merged: conflict',
      }),
    ).toBe('failed npm test, not reverted: conflict');
  });

  it.each([
    ['person', "failed a check, a person's merge: not reverted"],
    ['red', 'failed a check, main was red before: not reverted'],
  ] as const)('says why a %s hold left it unreverted', (held, text) => {
    expect(mainCheckText({ ...PASSED, passed: false, held })).toBe(text);
  });
});
