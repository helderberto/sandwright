import { parseRunArgs } from './parse-run-args.ts';

describe('parseRunArgs --pr', () => {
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

  it('reads --ignore-blockers, which takes no value', () => {
    expect(
      parseRunArgs({ argv: ['--issues', '126', '--ignore-blockers'], cwd: '/w' }),
    ).toMatchObject({ issues: [126], ignoreBlockers: true });
  });

  it('reads --adopt-any, which takes no value', () => {
    expect(parseRunArgs({ argv: ['--issues', '--adopt-any'], cwd: '/w' })).toMatchObject({
      issues: [],
      adoptAny: true,
    });
  });

  it('reads --fresh, which takes no value', () => {
    expect(parseRunArgs({ argv: ['--issues', '650', '--fresh'], cwd: '/w' })).toMatchObject({
      issues: [650],
      fresh: true,
    });
  });
});
