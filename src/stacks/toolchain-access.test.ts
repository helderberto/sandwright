import { stackToolchain } from './toolchain-access.ts';
import { stack } from './test-stack.ts';

const python = stack({
  name: 'python',
  toolchainPaths: ['~/.pyenv/versions', '~/.pyenv/shims', '~/.uv'],
  toolchainEnv: { PYENV_ROOT: '~/.pyenv' },
});

describe('stackToolchain', () => {
  it('mounts the paths that exist and points the version manager at its folder', () => {
    expect(
      stackToolchain({
        stacks: [python],
        home: '/home/me',
        exists: (path) => ['/home/me/.pyenv', '/home/me/.pyenv/versions'].includes(path),
      }),
    ).toEqual({
      mounts: ['/home/me/.pyenv/versions'],
      env: { PYENV_ROOT: '/home/me/.pyenv' },
    });
  });

  it('never mounts the manager folder itself, as a git clone holds a .git', () => {
    const { mounts } = stackToolchain({ stacks: [python], home: '/home/me', exists: () => true });

    expect(mounts).not.toContain('/home/me/.pyenv');
  });

  it('sets nothing for a toolchain the host lacks', () => {
    expect(stackToolchain({ stacks: [python], home: '/home/me', exists: () => false })).toEqual({
      mounts: [],
      env: {},
    });
  });

  it('drops a refused path even when it exists', () => {
    expect(
      stackToolchain({
        stacks: [stack({ toolchainPaths: ['~/.ssh'] })],
        home: '/home/me',
        exists: () => true,
      }),
    ).toEqual({ mounts: [], env: {} });
  });

  it('mounts a path once when two stacks list it', () => {
    expect(
      stackToolchain({
        stacks: [python, stack({ toolchainPaths: ['~/.uv'] })],
        home: '/home/me',
        exists: () => true,
      }).mounts,
    ).toEqual(['/home/me/.pyenv/versions', '/home/me/.pyenv/shims', '/home/me/.uv']);
  });
});
