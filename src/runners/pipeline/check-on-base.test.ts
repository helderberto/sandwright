import { checkOnBase } from './check-on-base.ts';
import type { Shell } from './tests-on-base.ts';

const shellWith = (exitCode: number) =>
  vi.fn<Shell>(async (command) => ({
    exitCode: command.includes('pnpm test') ? exitCode : 0,
    stdout: command.startsWith('mktemp') ? '/tmp/base\n' : '',
    stderr: '',
  }));

const input = (exec: Shell) => ({
  exec,
  log: async () => {},
  run: { base: 'abc123' },
  command: 'pnpm test',
});

describe('checkOnBase', () => {
  it('is true when the command fails on the base commit', async () => {
    const exec = shellWith(1);

    expect(await checkOnBase(input(exec))).toBe(true);
    expect(exec).toHaveBeenCalledWith(`git worktree add -q --detach '/tmp/base' abc123`);
    expect(exec).toHaveBeenCalledWith(`cd '/tmp/base' && pnpm test`);
  });

  it('is false when the command passes on the base commit', async () => {
    expect(await checkOnBase(input(shellWith(0)))).toBe(false);
  });

  it('removes the worktree either way', async () => {
    const exec = shellWith(1);

    await checkOnBase(input(exec));

    expect(exec).toHaveBeenLastCalledWith(`git worktree remove --force '/tmp/base'`);
  });
});
