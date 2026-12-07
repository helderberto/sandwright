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
      triage: false,
      pulls: null,
      adoptAny: false,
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
      triage: false,
      pulls: null,
      adoptAny: false,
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
      triage: false,
      pulls: null,
      adoptAny: false,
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

  it('reads --triage with --issues, to triage before picking the ready issues', () => {
    expect(parseRunArgs({ argv: ['--issues', '--triage'], cwd: '/w' })).toMatchObject({
      issues: [],
      triage: true,
    });
  });

  it.each([
    ['briefs', ['a.md', '--triage']],
    ['issues named', ['--issues', '5', '--triage']],
  ])('refuses --triage with %s', (_, argv) => {
    expect(() => parseRunArgs({ argv, cwd: '/w' })).toThrow(
      '--triage needs --issues, with no issue numbers',
    );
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

  it('reads the pull request numbers after --pr, to adopt them', () => {
    expect(parseRunArgs({ argv: ['--pr', '686', '687', '--no-merge'], cwd: '/w' })).toMatchObject({
      pulls: [686, 687],
      overrides: { merge: false },
    });
  });

  it('refuses --pr without a number', () => {
    expect(() => parseRunArgs({ argv: ['--pr'], cwd: '/w' })).toThrow('--pr needs a number');
  });

  it.each([
    ['briefs', ['a.md', '--pr', '686']],
    ['--issues', ['--issues', '670', '--pr', '686']],
    ['--branch', ['--pr', '686', '--branch', 'sandwright/a-1']],
  ])('refuses --pr with %s', (_, argv) => {
    expect(() => parseRunArgs({ argv, cwd: '/w' })).toThrow('Pass --pr alone');
  });

  it('reads --adopt-any, which takes no value', () => {
    expect(parseRunArgs({ argv: ['--issues', '--adopt-any'], cwd: '/w' })).toMatchObject({
      issues: [],
      adoptAny: true,
    });
  });
});
