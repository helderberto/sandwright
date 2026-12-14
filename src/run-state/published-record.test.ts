import { runRecord } from '#/test-support';
import { publishedRecord } from './published-record.ts';

describe('publishedRecord', () => {
  const done = runRecord({ status: 'done', prUrl: null, error: null });

  it('keeps the pull request URL', () => {
    expect(publishedRecord({ record: done, pr: 'https://github.com/me/app/pull/9' })).toEqual({
      ...done,
      prUrl: 'https://github.com/me/app/pull/9',
    });
  });

  it('keeps the evidence links on the record', () => {
    const evidence = [{ name: 'a.png', url: 'https://github.com/me/app/blob/e/a.png' }];

    expect(
      publishedRecord({ record: done, pr: 'https://github.com/me/app/pull/9', evidence }),
    ).toMatchObject({ evidence });
  });

  it('records why publishing failed, masked', () => {
    const token = ['ghp', 'abc123'].join('_');
    expect(publishedRecord({ record: done, pr: new Error(`denied ${token}`) })).toEqual({
      ...done,
      error: 'Not published: denied ***',
    });
  });

  it('makes a run whose pull request stays open need attention, with the reason', () => {
    const pr = 'https://github.com/me/app/pull/9';
    const merge = new Error('origin/main moved, and the branch conflicts with it in src/a.ts');

    expect(publishedRecord({ record: done, pr, merge })).toEqual({
      ...done,
      prUrl: pr,
      status: 'incomplete',
      error: 'Not merged: origin/main moved, and the branch conflicts with it in src/a.ts',
    });
  });

  it('leaves a merged run done', () => {
    const pr = 'https://github.com/me/app/pull/9';

    expect(publishedRecord({ record: done, pr, merge: 'merged' })).toEqual({ ...done, prUrl: pr });
  });

  it('leaves a run that was not published as it is', () => {
    expect(publishedRecord({ record: done, pr: undefined })).toBe(done);
  });
});

describe('publishedRecord, the main check', () => {
  const pr = 'https://github.com/me/app/pull/9';
  const done = runRecord({ status: 'done', prUrl: null, error: null });

  it('keeps what checking main found after the merge', () => {
    const record = publishedRecord({
      record: done,
      pr,
      merge: 'merged',
      mainCheck: {
        passed: false,
        failed: { command: 'npm test', output: 'boom' },
        revert: 'https://github.com/me/app/pull/10',
      },
    });

    expect(record.mainCheck).toEqual({
      passed: false,
      failed: 'npm test',
      revert: 'https://github.com/me/app/pull/10',
      held: null,
    });
  });

  it('keeps a run unchecked when main was not checked', () => {
    expect(publishedRecord({ record: done, pr, merge: 'merged' }).mainCheck).toBeNull();
  });
});
