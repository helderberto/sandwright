import { parseRunArgs } from './parse-run-args.ts';

describe('parseRunArgs --watch', () => {
  it('reads --watch with every ready issue, and its poll and daily budget', () => {
    expect(
      parseRunArgs({
        argv: ['--issues', '--watch', '--poll', '10m', '--daily-budget', '4h'],
        cwd: '/w',
      }),
    ).toMatchObject({
      issues: [],
      watch: true,
      pollMs: 10 * 60 * 1000,
      dailyBudgetMs: 4 * 60 * 60 * 1000,
    });
  });

  it.each([
    ['briefs', ['a.md', '--watch']],
    ['no task', ['--watch']],
    ['issue numbers', ['--issues', '42', '--watch']],
  ])('refuses --watch with %s', (_, argv) => {
    expect(() => parseRunArgs({ argv, cwd: '/w' })).toThrow(
      '--watch needs --issues, without numbers',
    );
  });

  it.each([['--poll'], ['--daily-budget']])('refuses %s without --watch', (flag) => {
    expect(() => parseRunArgs({ argv: ['--issues', flag, '5m'], cwd: '/w' })).toThrow(
      `${flag} needs --watch`,
    );
  });
});
