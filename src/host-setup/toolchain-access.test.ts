import { toolchainAccess } from './toolchain-access.ts';

const rust = {
  name: 'rust',
  markers: ['Cargo.toml'],
  setup: [],
  checks: [],
  cache: {},
  env: {},
  toolchainPaths: ['~/.rustup'],
  toolchainEnv: { RUSTUP_HOME: '~/.rustup' },
  requires: [],
  installHint: '',
};

describe('toolchainAccess', () => {
  it('joins the asdf folder and the stacks toolchain folders', () => {
    expect(
      toolchainAccess({
        stacks: [rust],
        files: ['Cargo.toml'],
        home: '/home/me',
        env: { PATH: '/home/me/.asdf/shims:/usr/bin' },
        exists: () => true,
      }),
    ).toEqual({
      mounts: ['/home/me/.asdf', '/home/me/.rustup'],
      env: { ASDF_DATA_DIR: '/home/me/.asdf', RUSTUP_HOME: '/home/me/.rustup' },
    });
  });

  it('leaves out the folders of a stack the repo does not use', () => {
    expect(
      toolchainAccess({
        stacks: [rust],
        files: ['main.go'],
        home: '/home/me',
        env: {},
        exists: () => true,
      }),
    ).toEqual({ mounts: [], env: {} });
  });

  it('is empty on a host with no version manager', () => {
    expect(
      toolchainAccess({
        stacks: [rust],
        files: ['Cargo.toml'],
        home: '/home/me',
        env: {},
        exists: () => false,
      }),
    ).toEqual({ mounts: [], env: {} });
  });
});
