import { changedCheckScript, checkGuard, isGuardedPath } from './check-guard.ts';

const manifest = {
  scripts: {
    lint: 'eslint .',
    typecheck: 'tsc --noEmit',
    test: 'vitest run',
    pretest: 'npm run build',
    build: 'node build.ts',
    format: 'prettier --write .',
  },
  dependencies: { a: '1.0.0' },
};

describe('checkGuard', () => {
  it('guards the project config and the policy file, whatever the checks', () => {
    expect(checkGuard({ config: { checks: [] }, manifest: undefined }).paths).toEqual([
      '.sandwright/config.json',
      '.sandwright/policy.json',
    ]);
  });

  it('guards the configs of the tools the checks run, through their scripts', () => {
    const { paths } = checkGuard({ config: { checks: ['npm run lint', 'npm test'] }, manifest });

    expect(paths).toEqual(
      expect.arrayContaining(['**/eslint.config.*', '**/.eslintrc*', '**/vitest.config.*']),
    );
    expect(paths).not.toContain('**/tsconfig*.json');
    expect(paths).not.toContain('**/.prettierrc*');
  });

  it('guards the typecheck and test tools when the config sets no checks', () => {
    const { paths } = checkGuard({ config: undefined, manifest });

    expect(paths).toEqual(expect.arrayContaining(['**/tsconfig*.json', '**/vitest.config.*']));
  });

  it('guards the checkGuard entries', () => {
    const config = { checks: [], checkGuard: ['scripts/check/**', 'pytest.ini'] };

    expect(checkGuard({ config, manifest }).paths).toEqual(
      expect.arrayContaining(['scripts/check/**', 'pytest.ini']),
    );
  });

  it('lists the scripts a check runs, directly, through another script or as a pre script', () => {
    const { scripts } = checkGuard({ config: { checks: ['npm test'] }, manifest });

    expect(scripts).toEqual(expect.arrayContaining(['build', 'pretest', 'test']));
    expect(scripts).not.toContain('format');
  });

  it('lists every pre and post script of a reached script, present or not', () => {
    const { scripts } = checkGuard({ config: { checks: ['npm run lint'] }, manifest });

    expect(scripts).toEqual(expect.arrayContaining(['prelint', 'lint', 'postlint']));
  });

  it('reads a check through any package manager', () => {
    const config = { checks: ['pnpm run lint', 'yarn typecheck', 'bun run test --x'] };

    expect(checkGuard({ config, manifest }).scripts).toEqual(
      expect.arrayContaining(['build', 'lint', 'pretest', 'test', 'typecheck']),
    );
  });
});

describe('isGuardedPath', () => {
  const paths = ['.sandwright/config.json', '**/vitest.config.*', 'scripts/check/**'];

  it.each([
    '.sandwright/config.json',
    'vitest.config.ts',
    'pkg/vitest.config.mts',
    'scripts/check/a.sh',
  ])('guards %s', (path) => {
    expect(isGuardedPath({ path, paths })).toBe(true);
  });

  it.each(['src/a.test.ts', 'scripts/other.sh', 'package.json'])('leaves %s', (path) => {
    expect(isGuardedPath({ path, paths })).toBe(false);
  });
});

describe('changedCheckScript', () => {
  const scripts = ['test', 'build'];

  it('names a check script the branch changes', () => {
    const after = { ...manifest, scripts: { ...manifest.scripts, build: 'true' } };

    expect(changedCheckScript({ scripts, before: manifest, after })).toBe('build');
  });

  it('names a check script the branch removes', () => {
    const rest = Object.fromEntries(
      Object.entries(manifest.scripts).filter(([name]) => name !== 'test'),
    );

    expect(changedCheckScript({ scripts, before: manifest, after: { scripts: rest } })).toBe(
      'test',
    );
  });

  it('names a pre script the branch adds to a check', () => {
    const rest = Object.fromEntries(
      Object.entries(manifest.scripts).filter(([name]) => name !== 'pretest'),
    );
    const before = { ...manifest, scripts: rest };
    const config = { checks: ['npm test'] };
    const { scripts: guarded } = checkGuard({ config, manifest: before });

    expect(changedCheckScript({ scripts: guarded, before, after: manifest })).toBe('pretest');
  });

  it('allows a change to dependencies or to a script no check runs', () => {
    const after = {
      scripts: { ...manifest.scripts, format: 'prettier --check .' },
      dependencies: { a: '2.0.0', b: '1.0.0' },
    };

    expect(changedCheckScript({ scripts, before: manifest, after })).toBeNull();
  });
});
