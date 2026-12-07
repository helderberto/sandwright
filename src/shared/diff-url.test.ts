import { diffUrl } from './diff-url.ts';

const diff = {
  files: [],
  added: 0,
  removed: 0,
  compareUrl: 'https://github.com/me/app/compare/main...b',
};

describe('diffUrl', () => {
  it("links the pull request's files when there is one", () => {
    expect(diffUrl({ prUrl: 'https://github.com/me/app/pull/9', diff })).toBe(
      'https://github.com/me/app/pull/9/files',
    );
  });

  it('links the compare view without a pull request', () => {
    expect(diffUrl({ prUrl: null, diff })).toBe(diff.compareUrl);
  });

  it('has no link without either', () => {
    expect(diffUrl({ prUrl: null, diff: { ...diff, compareUrl: null } })).toBeNull();
    expect(diffUrl({ prUrl: null, diff: null })).toBeNull();
  });
});
