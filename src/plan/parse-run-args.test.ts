import { parseDuration, parseRunArgs } from './parse-run-args.js';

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
    });
  });

  it("allows no briefs, so the project's briefs folder can be used", () => {
    expect(parseRunArgs({ argv: [], cwd: '/w' })).toEqual({
      briefs: [],
      repo: '/w',
      overrides: {},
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

  it('rejects an unknown flag', () => {
    expect(() => parseRunArgs({ argv: ['--fast', 'a.md'], cwd: '/w' })).toThrow(
      'Unknown flag --fast',
    );
  });
});
