import { recordedMainCheck } from './main-check-record.ts';

describe('recordedMainCheck', () => {
  it('keeps a pass as one', () => {
    expect(recordedMainCheck({ passed: true })).toEqual({
      passed: true,
      failed: null,
      revert: null,
      held: null,
    });
  });

  it('keeps the failing command and the revert that fixed it', () => {
    expect(
      recordedMainCheck({
        passed: false,
        failed: { command: 'npm test', output: 'boom' },
        revert: 'https://github.com/me/app/pull/31',
      }),
    ).toEqual({
      passed: false,
      failed: 'npm test',
      revert: 'https://github.com/me/app/pull/31',
      held: null,
    });
  });

  it('says why a revert did not merge, and why none was tried', () => {
    expect(
      recordedMainCheck({ passed: false, revert: new Error('conflict'), held: 'red' }),
    ).toMatchObject({ revert: 'not merged: conflict', held: 'red' });
  });
});
