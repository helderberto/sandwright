import { bumpOf, bumpVersion } from './bump-version.ts';

describe('bumpOf', () => {
  it('takes the largest bump among the sections', () => {
    expect(bumpOf(['Fixed', 'Added'])).toBe('minor');
    expect(bumpOf(['Fixed', 'Security'])).toBe('patch');
    expect(bumpOf(['Added', 'Removed'])).toBe('major');
  });

  it('finds no bump without sections', () => {
    expect(bumpOf([])).toBeNull();
  });
});

describe('bumpVersion', () => {
  it('follows SemVer from 1.0.0 on', () => {
    expect(bumpVersion({ current: '1.4.2', bump: 'major' })).toBe('2.0.0');
    expect(bumpVersion({ current: '1.4.2', bump: 'minor' })).toBe('1.5.0');
    expect(bumpVersion({ current: '1.4.2', bump: 'patch' })).toBe('1.4.3');
  });

  it('bumps the minor for a breaking change before 1.0.0', () => {
    expect(bumpVersion({ current: '0.3.1', bump: 'major' })).toBe('0.4.0');
  });

  it('refuses a version that is not x.y.z', () => {
    expect(() => bumpVersion({ current: '1.0', bump: 'patch' })).toThrow(
      '1.0 is not a x.y.z version',
    );
  });
});
