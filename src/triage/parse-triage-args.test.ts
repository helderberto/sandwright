import { parseTriageArgs } from './parse-triage-args.ts';

describe('parseTriageArgs', () => {
  it('triages the current folder for real by default', () => {
    expect(parseTriageArgs({ argv: [], cwd: '/home/me/app' })).toEqual({
      repo: '/home/me/app',
      dryRun: false,
    });
  });

  it('reads --dry-run and --repo, in any order', () => {
    expect(
      parseTriageArgs({ argv: ['--dry-run', '--repo', '../api'], cwd: '/home/me/app' }),
    ).toEqual({ repo: '/home/me/api', dryRun: true });
  });

  it('needs a path after --repo', () => {
    expect(() => parseTriageArgs({ argv: ['--repo', '--dry-run'], cwd: '/w' })).toThrow(
      '--repo needs a path',
    );
  });

  it('rejects anything else, with the usage', () => {
    expect(() => parseTriageArgs({ argv: ['--yes'], cwd: '/w' })).toThrow(
      'Unknown triage option: --yes. Usage: sandwright triage',
    );
  });
});
