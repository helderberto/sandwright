import { parseCleanArgs } from './parse-clean-args.ts';

describe('parseCleanArgs', () => {
  it('plans only, in the current folder, by default', () => {
    expect(parseCleanArgs({ argv: [], cwd: '/home/me/app' })).toEqual({
      repo: '/home/me/app',
      branches: false,
      force: false,
      yes: false,
    });
  });

  it('reads every flag, in any order', () => {
    expect(
      parseCleanArgs({
        argv: ['--yes', '--repo', '../api', '--force', '--branches'],
        cwd: '/home/me/app',
      }),
    ).toEqual({ repo: '/home/me/api', branches: true, force: true, yes: true });
  });

  it('needs a path after --repo', () => {
    expect(() => parseCleanArgs({ argv: ['--repo'], cwd: '/w' })).toThrow('--repo needs a path');
    expect(() => parseCleanArgs({ argv: ['--repo', '--yes'], cwd: '/w' })).toThrow(
      '--repo needs a path',
    );
  });

  it('rejects anything else, with the usage', () => {
    expect(() => parseCleanArgs({ argv: ['-y'], cwd: '/w' })).toThrow(
      'Unknown clean option: -y. Usage: sandwright clean',
    );
  });
});
