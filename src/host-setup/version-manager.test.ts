import { sandboxPath, versionManagerAccess } from './version-manager.ts';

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

  it('mounts the subfolders asdf runs from when it is a git clone', () => {
    const access = versionManagerAccess({
      env: { PATH: '/Users/me/.asdf/shims:/usr/bin' },
      home,
      holdsGit: (dir) => dir === '/Users/me/.asdf',
    });

    expect(access.mounts).toEqual([
      '/Users/me/.asdf/bin',
      '/Users/me/.asdf/lib',
      '/Users/me/.asdf/libexec',
      '/Users/me/.asdf/installs',
      '/Users/me/.asdf/shims',
      '/Users/me/.asdf/plugins',
      '/Users/me/.asdf/downloads',
    ]);
    expect(access.env).toEqual({ ASDF_DATA_DIR: '/Users/me/.asdf' });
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

describe('sandboxPath', () => {
  it('drops asdf install folders so the shims pick the project version', () => {
    expect(
      sandboxPath({
        env: {
          PATH: '/Users/me/.asdf/installs/nodejs/26.13.1/bin:/Users/me/.asdf/shims:/usr/bin',
        },
        home,
      }),
    ).toBe('/Users/me/.asdf/shims:/usr/bin');
  });

  it('keeps install folders without asdf shims on PATH', () => {
    const path = '/Users/me/.asdf/installs/nodejs/26.13.1/bin:/usr/bin';
    expect(sandboxPath({ env: { PATH: path }, home })).toBe(path);
  });

  it('keeps other folders, an nvm Node included', () => {
    const path = '/Users/me/.nvm/versions/node/v24.22.0/bin:/opt/homebrew/bin';
    expect(sandboxPath({ env: { PATH: path }, home })).toBe(path);
  });
});
