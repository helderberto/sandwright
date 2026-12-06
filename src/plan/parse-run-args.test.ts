import { parseDuration, parseRunArgs } from './parse-run-args.ts';

describe('parseDuration', () => {
  it('reads hours, minutes and seconds', () => {
    expect(parseDuration('2h')).toBe(2 * 60 * 60 * 1000);
    expect(parseDuration('30m')).toBe(30 * 60 * 1000);
    expect(parseDuration('90s')).toBe(90 * 1000);
  });

  it('rejects anything else', () => {
    expect(() => parseDuration('2 hours')).toThrow('Invalid duration');
  });
});

describe('parseRunArgs', () => {
  it('resolves briefs against the working directory and records no overrides by default', () => {
    expect(parseRunArgs({ argv: ['a.md', 'b.md'], cwd: '/work/repo' })).toEqual({
      briefs: ['/work/repo/a.md', '/work/repo/b.md'],
      repo: '/work/repo',
      overrides: {},
      issues: null,
      keepAwake: null,
      branch: null,
      watch: false,
      pollMs: null,
      dailyBudgetMs: null,
    });
  });

  it('records only the flags that were given', () => {
    const args = parseRunArgs({
      argv: [
        '--repo',
        '../other',
        '--parallel',
        '3',
        '--budget',
        '2h',
        '--iterations',
        '4',
        '--model',
        'claude-sonnet-5-5',
        'x.md',
      ],
      cwd: '/work/repo',
    });

    expect(args).toEqual({
      briefs: ['/work/repo/x.md'],
      repo: '/work/other',
      overrides: {
        parallel: 3,
        budgetMs: 2 * 60 * 60 * 1000,
        maxIterations: 4,
        model: 'claude-sonnet-5-5',
      },
      issues: null,
      keepAwake: null,
      branch: null,
      watch: false,
      pollMs: null,
      dailyBudgetMs: null,
    });
  });

  it("allows no briefs, so the project's briefs folder can be used", () => {
    expect(parseRunArgs({ argv: [], cwd: '/w' })).toEqual({
      briefs: [],
      repo: '/w',
      overrides: {},
      issues: null,
      keepAwake: null,
      branch: null,
      watch: false,
      pollMs: null,
      dailyBudgetMs: null,
    });
  });

  it('rejects a non-positive count', () => {
    expect(() => parseRunArgs({ argv: ['--parallel', '0', 'a.md'], cwd: '/w' })).toThrow(
      '--parallel',
    );
  });

  it('reads --budget none as no time limit', () => {
    expect(parseRunArgs({ argv: ['--budget', 'none'], cwd: '/w' }).overrides).toEqual({
      budgetMs: null,
    });
  });

  it('reads the sandbox to use', () => {
    expect(parseRunArgs({ argv: ['--sandbox', 'bwrap'], cwd: '/w' }).overrides).toEqual({
      sandbox: 'bwrap',
    });
  });

  it('rejects a sandbox it does not know, listing the ones it does', () => {
    expect(() => parseRunArgs({ argv: ['--sandbox', 'docker'], cwd: '/w' })).toThrow(
      '--sandbox must be one of seatbelt, bwrap',
    );
  });

  it('reads --no-keep-awake, which takes no value', () => {
    expect(parseRunArgs({ argv: ['--no-keep-awake', 'a.md'], cwd: '/w' })).toMatchObject({
      keepAwake: false,
      briefs: ['/w/a.md'],
    });
  });

  it.each([
    ['--merge', true],
    ['--no-merge', false],
  ])('reads %s, which takes no value', (flag, merge) => {
    expect(parseRunArgs({ argv: [flag, 'a.md'], cwd: '/w' })).toMatchObject({
      briefs: ['/w/a.md'],
      overrides: { merge },
    });
  });

  it('rejects an unknown flag', () => {
    expect(() => parseRunArgs({ argv: ['--fast', 'a.md'], cwd: '/w' })).toThrow(
      'Unknown flag --fast',
    );
  });

  it('reads --issues alone as every ready issue', () => {
    expect(parseRunArgs({ argv: ['--issues'], cwd: '/w' }).issues).toEqual([]);
  });

  it('reads the issue numbers after --issues, then the other flags', () => {
    const args = parseRunArgs({ argv: ['--issues', '670', '671', '--parallel', '2'], cwd: '/w' });

    expect(args).toMatchObject({ issues: [670, 671], overrides: { parallel: 2 } });
  });

  it('refuses briefs and issues together', () => {
    expect(() => parseRunArgs({ argv: ['a.md', '--issues', '670'], cwd: '/w' })).toThrow(
      'Pass brief files or --issues, not both',
    );
  });

  it('reads --branch with one brief, to keep working on that branch', () => {
    expect(
      parseRunArgs({ argv: ['a.md', '--branch', 'sandwright/a-20261205-0930'], cwd: '/w' }),
    ).toMatchObject({ briefs: ['/w/a.md'], branch: 'sandwright/a-20261205-0930' });
  });

  it('reads --branch with one issue', () => {
    expect(
      parseRunArgs({ argv: ['--issues', '42', '--branch', 'sandwright/42-x-1'], cwd: '/w' }),
    ).toMatchObject({ issues: [42], branch: 'sandwright/42-x-1' });
  });

  it.each([
    ['no task', ['--branch', 'sandwright/a-1']],
    ['two briefs', ['a.md', 'b.md', '--branch', 'sandwright/a-1']],
    ['every ready issue', ['--issues', '--branch', 'sandwright/a-1']],
    ['two issues', ['--issues', '1', '2', '--branch', 'sandwright/a-1']],
  ])('refuses --branch with %s', (_, argv) => {
    expect(() => parseRunArgs({ argv, cwd: '/w' })).toThrow(
      '--branch needs exactly one brief or one issue',
    );
  });

  it.each([['-x'], ['a..b'], ['a b'], ['a/'], ['a.lock'], ['main'], ['sandwright/../main']])(
    'refuses the branch name %s',
    (name) => {
      expect(() => parseRunArgs({ argv: ['a.md', '--branch', name], cwd: '/w' })).toThrow(
        `Invalid branch "${name}": --branch takes a branch sandwright made, under sandwright/`,
      );
    },
  );

  it('refuses an issue run on the default branch', () => {
    expect(() => parseRunArgs({ argv: ['--issues', '5', '--branch', 'main'], cwd: '/w' })).toThrow(
      'Invalid branch "main"',
    );
  });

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
