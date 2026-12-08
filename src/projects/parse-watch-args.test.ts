import { parseWatchArgs } from './parse-watch-args.ts';

describe('parseWatchArgs', () => {
  it('watches with no arguments', () => {
    expect(parseWatchArgs({ argv: [], cwd: '/me' })).toEqual({ action: 'watch' });
  });

  it('lists with --list', () => {
    expect(parseWatchArgs({ argv: ['--list'], cwd: '/me' })).toEqual({ action: 'list' });
  });

  it.each(['add', 'rm'] as const)('reads %s with the path made absolute', (action) => {
    expect(parseWatchArgs({ argv: [action, 'app'], cwd: '/me' })).toEqual({
      action,
      repo: '/me/app',
    });
  });

  it.each([[['add']], [['rm', 'a', 'b']], [['--all']], [['list']]])('refuses %j', (argv) => {
    expect(() => parseWatchArgs({ argv, cwd: '/me' })).toThrow('Usage: sandwright watch');
  });
});
