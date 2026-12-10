import { releaseVersionOf } from './release-commit.ts';

describe('releaseVersionOf', () => {
  it('reads the version of a release commit', () => {
    expect(releaseVersionOf('chore(release): v0.41.0')).toBe('0.41.0');
  });

  it('reads the version of a squash-merged release pull request', () => {
    expect(releaseVersionOf('chore(release): v1.2.3 (#301)')).toBe('1.2.3');
  });

  it('returns null for any other commit', () => {
    expect(releaseVersionOf('feat: add a thing')).toBeNull();
    expect(releaseVersionOf('chore(release): v1.2')).toBeNull();
    expect(releaseVersionOf('fix: revert chore(release): v1.2.3')).toBeNull();
  });
});
