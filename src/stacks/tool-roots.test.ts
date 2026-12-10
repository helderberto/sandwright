import { toolRoots } from './tool-roots.ts';
import { stack } from './test-stack.ts';

const host = (links: Readonly<Record<string, string>>) => ({
  isFile: (path: string) => path in links,
  realpath: (path: string) => links[path] ?? path,
  holdsGit: () => false,
});

const input = (links: Readonly<Record<string, string>>, overrides = {}) => ({
  stacks: [stack({ requires: ['go'] })],
  path: '/usr/local/bin:/usr/bin',
  home: '/home/runner',
  ...host(links),
  ...overrides,
});

describe('toolRoots', () => {
  it('mounts the install root a linked tool resolves to, as a runner image keeps Go outside /usr', () => {
    expect(
      toolRoots(input({ '/usr/bin/go': '/opt/hostedtoolcache/go/1.24.0/x64/bin/go' })),
    ).toEqual(['/opt/hostedtoolcache/go/1.24.0/x64']);
  });

  it('leaves out a tool that lives in the system folders', () => {
    expect(toolRoots(input({ '/usr/bin/go': '/usr/lib/go/bin/go' }))).toEqual([]);
  });

  it('takes the first PATH folder that holds the tool', () => {
    expect(
      toolRoots(
        input({
          '/usr/local/bin/go': '/opt/a/bin/go',
          '/usr/bin/go': '/opt/b/bin/go',
        }),
      ),
    ).toEqual(['/opt/a']);
  });

  it('uses the tool folder itself when it is not named bin', () => {
    expect(
      toolRoots(
        input({ '/usr/bin/go': '/opt/zig/zig' }, { stacks: [stack({ requires: ['go'] })] }),
      ),
    ).toEqual(['/opt/zig']);
  });

  it('falls back to the bin folder when the root would hold home secrets', () => {
    expect(
      toolRoots(
        input(
          { '/home/runner/.cargo/bin/cargo': '/home/runner/.cargo/bin/rustup' },
          { stacks: [stack({ requires: ['cargo'] })], path: '/home/runner/.cargo/bin' },
        ),
      ),
    ).toEqual(['/home/runner/.cargo/bin']);
  });

  it('falls back to the bin folder when the root holds a .git', () => {
    expect(
      toolRoots(
        input(
          { '/home/runner/.pyenv/shims/python3': '/home/runner/.pyenv/shims/python3' },
          {
            stacks: [stack({ requires: ['python3'] })],
            path: '/home/runner/.pyenv/shims',
            holdsGit: (dir: string) => dir === '/home/runner/.pyenv',
          },
        ),
      ),
    ).toEqual(['/home/runner/.pyenv/shims']);
  });

  it('skips a tool no PATH folder holds, and lists a root once', () => {
    expect(
      toolRoots(
        input(
          { '/usr/bin/go': '/opt/go/bin/go', '/usr/bin/gofmt': '/opt/go/bin/gofmt' },
          { stacks: [stack({ requires: ['go', 'gofmt', 'missing'] })] },
        ),
      ),
    ).toEqual(['/opt/go']);
  });
});
