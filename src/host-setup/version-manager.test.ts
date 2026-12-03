import { versionManagerAccess } from './version-manager.ts';

const home = '/Users/me';

describe('versionManagerAccess', () => {
  it('gives the sandbox the asdf data folder when asdf shims are on PATH', () => {
    expect(versionManagerAccess({ env: { PATH: '/Users/me/.asdf/shims:/usr/bin' }, home })).toEqual(
      { env: { ASDF_DATA_DIR: '/Users/me/.asdf' }, mounts: ['/Users/me/.asdf'] },
    );
  });

  it('follows a custom ASDF_DATA_DIR', () => {
    expect(
      versionManagerAccess({
        env: { PATH: '/opt/asdf/shims:/usr/bin', ASDF_DATA_DIR: '/opt/asdf' },
        home,
      }),
    ).toEqual({ env: { ASDF_DATA_DIR: '/opt/asdf' }, mounts: ['/opt/asdf'] });
  });

  it('adds nothing without asdf shims on PATH', () => {
    expect(versionManagerAccess({ env: { PATH: '/opt/homebrew/bin:/usr/bin' }, home })).toEqual({
      env: {},
      mounts: [],
    });
  });

  it('adds nothing without a PATH', () => {
    expect(versionManagerAccess({ env: {}, home })).toEqual({ env: {}, mounts: [] });
  });
});
