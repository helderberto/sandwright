import { parseRunArgs } from './parse-run-args.ts';

describe('parseRunArgs: --sandbox', () => {
  it('reads the sandbox to use', () => {
    expect(parseRunArgs({ argv: ['--sandbox', 'sandwright'], cwd: '/w' }).overrides).toEqual({
      sandbox: 'sandwright',
    });
  });

  it('rejects a sandbox it does not know, naming the one it has', () => {
    expect(() => parseRunArgs({ argv: ['--sandbox', 'docker'], cwd: '/w' })).toThrow(
      '--sandbox must be sandwright, its own and only sandbox',
    );
  });

  it('tells a run that names a removed sandbox to drop the flag', () => {
    expect(() => parseRunArgs({ argv: ['--sandbox', 'bwrap'], cwd: '/w' })).toThrow(
      '--sandbox "bwrap" is a removed sandbox: delete the setting, since sandwright\'s own sandbox is the only one',
    );
  });
});
