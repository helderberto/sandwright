import { parseQueueArgs } from './parse-queue-args.ts';

const CWD = '/code/app';

describe('parseQueueArgs', () => {
  it('lists with no subcommand', () => {
    expect(parseQueueArgs({ argv: [], cwd: CWD })).toEqual({ action: 'list', repo: CWD });
  });

  it('adds issues and pull requests as a sandwright run', () => {
    expect(parseQueueArgs({ argv: ['add', '--issues', '160', '161'], cwd: CWD })).toEqual({
      action: 'add',
      repo: CWD,
      argv: ['run', '--issues', '160', '161'],
    });
    expect(parseQueueArgs({ argv: ['add', '--pr', '7', '--no-merge'], cwd: CWD })).toMatchObject({
      argv: ['run', '--pr', '7', '--no-merge'],
    });
  });

  it('adds a continue with its options', () => {
    expect(
      parseQueueArgs({ argv: ['add', '--continue', 'abc123', '--iterations', '3'], cwd: CWD }),
    ).toMatchObject({ action: 'add', argv: ['continue', 'abc123', '--iterations', '3'] });
  });

  it('takes --repo out of the batch and resolves it against the current folder', () => {
    expect(
      parseQueueArgs({ argv: ['add', '--repo', '../other', '--issues', '1'], cwd: CWD }),
    ).toEqual({ action: 'add', repo: '/code/other', argv: ['run', '--issues', '1'] });
  });

  it('removes one batch, and runs the queue', () => {
    expect(parseQueueArgs({ argv: ['rm', 'a1b2c3'], cwd: CWD })).toEqual({
      action: 'rm',
      repo: CWD,
      id: 'a1b2c3',
    });
    expect(parseQueueArgs({ argv: ['run'], cwd: CWD })).toEqual({ action: 'run', repo: CWD });
  });

  it.each([
    [['add']],
    [['add', '--continue']],
    [['add', 'fix.md']],
    [['rm']],
    [['rm', 'a', 'b']],
    [['run', 'extra']],
    [['nope']],
    [['--repo']],
  ])('refuses %j with the usage', (argv) => {
    expect(() => parseQueueArgs({ argv, cwd: CWD })).toThrow('Usage: sandwright queue');
  });
});
