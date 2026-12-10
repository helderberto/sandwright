import { stackToolchain } from './toolchain-access.ts';
import { stack } from './test-stack.ts';

const python = stack({
  name: 'python',
  toolchainPaths: ['~/.pyenv', '~/.uv'],
  toolchainEnv: { PYENV_ROOT: '~/.pyenv' },
});

describe('stackToolchain', () => {
  it('mounts the paths that exist and points the version manager at its folder', () => {
    expect(
      stackToolchain({
        stacks: [python],
        home: '/home/me',
        hostEnv: {},
        exists: (path) => path === '/home/me/.pyenv',
      }),
    ).toEqual({ mounts: ['/home/me/.pyenv'], env: { PYENV_ROOT: '/home/me/.pyenv' } });
  });

  it('follows the host env var when the manager lives elsewhere', () => {
    expect(
      stackToolchain({
        stacks: [python],
        home: '/home/me',
        hostEnv: { PYENV_ROOT: '/data/pyenv' },
        exists: () => true,
      }),
    ).toEqual({
      mounts: ['/home/me/.pyenv', '/home/me/.uv', '/data/pyenv'],
      env: { PYENV_ROOT: '/data/pyenv' },
    });
  });

  it('sets nothing for a toolchain the host lacks', () => {
    expect(
      stackToolchain({ stacks: [python], home: '/home/me', hostEnv: {}, exists: () => false }),
    ).toEqual({ mounts: [], env: {} });
  });

  it('drops a refused path even when it exists', () => {
    expect(
      stackToolchain({
        stacks: [stack({ toolchainPaths: ['~/.ssh'] })],
        home: '/home/me',
        hostEnv: {},
        exists: () => true,
      }),
    ).toEqual({ mounts: [], env: {} });
  });
});
