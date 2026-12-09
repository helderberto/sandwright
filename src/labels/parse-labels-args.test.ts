import { parseLabelsArgs } from './parse-labels-args.ts';

describe('parseLabelsArgs', () => {
  it('defaults to the current folder and a real run', () => {
    expect(parseLabelsArgs({ argv: [], cwd: '/code/app' })).toEqual({
      repo: '/code/app',
      dryRun: false,
    });
  });

  it('reads --dry-run and --repo', () => {
    expect(
      parseLabelsArgs({ argv: ['--dry-run', '--repo', '../other'], cwd: '/code/app' }),
    ).toEqual({
      repo: '/code/other',
      dryRun: true,
    });
  });

  it('refuses --repo without a path, and an unknown option', () => {
    expect(() => parseLabelsArgs({ argv: ['--repo'], cwd: '/c' })).toThrow('--repo needs a path');
    expect(() => parseLabelsArgs({ argv: ['--force'], cwd: '/c' })).toThrow(
      'Unknown labels option: --force',
    );
  });
});
