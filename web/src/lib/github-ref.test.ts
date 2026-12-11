import { githubRef } from './github-ref';

describe('githubRef', () => {
  it('names a pull request by its number', () => {
    expect(githubRef('https://github.com/o/r/pull/221')).toBe('PR #221');
  });

  it('names an issue by its number', () => {
    expect(githubRef('https://github.com/o/r/issues/17')).toBe('Issue #17');
  });

  it('names any other link plainly', () => {
    expect(githubRef('https://github.com/o/r/compare/main...b')).toBe('Link');
  });
});
