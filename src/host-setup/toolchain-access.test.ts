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

  it('mounts the install folder of a program a link leads out of the system folders', () => {
    const go = {
      ...rust,
      name: 'go',
      markers: ['go.mod'],
      requires: ['go'],
      toolchainPaths: [],
      toolchainEnv: {},
    };

    expect(
      toolchainAccess({
        stacks: [go],
        files: ['go.mod'],
        home: '/home/me',
        env: { PATH: '/usr/bin' },
        exists: (path) => path === '/usr/bin/go',
        realpath: () => '/opt/hostedtoolcache/go/1.24.0/x64/bin/go',
      }).mounts,
    ).toEqual(['/opt/hostedtoolcache/go/1.24.0/x64']);
  });
});
