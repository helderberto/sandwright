import { parseMainCheck } from './parse-main-check.ts';

describe('parseMainCheck', () => {
  it('reads what the check found', () => {
    const check = { passed: false, failed: 'npm test', revert: 'https://x/pull/3', held: null };

    expect(parseMainCheck(check)).toEqual(check);
  });

  it('fills what a record left out, and drops what is malformed', () => {
    expect(parseMainCheck({ passed: true, held: 'nobody', failed: 3 })).toEqual({
      passed: true,
      failed: null,
      revert: null,
      held: null,
    });
  });

  it.each([null, 'passed', { passed: 'yes' }, []])('is null for %j', (value) => {
    expect(parseMainCheck(value)).toBeNull();
  });
});
