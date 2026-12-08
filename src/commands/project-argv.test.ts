import { parseRunArgs } from '#/plan';
import { projectArgv } from './project-argv.ts';

const parse = (argv: readonly string[]) => parseRunArgs({ argv, cwd: '/elsewhere' });

describe('projectArgv', () => {
  it('watches the repo issues, with no budget or parallel when unset', () => {
    const args = parse(projectArgv({ repo: '/work/app', dailyBudgetMs: null, parallel: null }));

    expect(args).toMatchObject({
      issues: [],
      watch: true,
      repo: '/work/app',
      dailyBudgetMs: null,
    });
    expect(args.overrides.parallel).toBeUndefined();
  });

  it('passes the daily budget and parallel in a form run accepts', () => {
    const args = parse(
      projectArgv({ repo: '/work/app', dailyBudgetMs: 6 * 3_600_000, parallel: 2 }),
    );

    expect(args.dailyBudgetMs).toBe(6 * 3_600_000);
    expect(args.overrides.parallel).toBe(2);
  });
});
