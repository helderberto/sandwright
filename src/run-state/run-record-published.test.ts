import { runRecord } from '#/test-support';
import { publishedRecord } from './run-record.ts';

describe('publishedRecord', () => {
  const done = runRecord({ status: 'done', prUrl: null, error: null });

  it('keeps the pull request URL', () => {
    expect(publishedRecord({ record: done, pr: 'https://github.com/me/app/pull/9' })).toEqual({
      ...done,
      prUrl: 'https://github.com/me/app/pull/9',
    });
  });

  it('records why publishing failed, masked', () => {
    const token = ['ghp', 'abc123'].join('_');
    expect(publishedRecord({ record: done, pr: new Error(`denied ${token}`) })).toEqual({
      ...done,
      error: 'Not published: denied ***',
    });
  });

  it('leaves a run that was not published as it is', () => {
    expect(publishedRecord({ record: done, pr: undefined })).toBe(done);
  });
});
