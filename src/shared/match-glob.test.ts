import { matchesGlob } from 'node:path';

import { matchGlob } from './match-glob.ts';

const globs = [
  '.sandwright/config.json',
  '**/vitest.config.*',
  '**/.eslintrc*',
  '**/tsconfig*.json',
  'scripts/check/**',
  'scripts/*.sh',
  'a?c.ts',
  '**/*.{yml,yaml}',
  'src/**/fixtures/*.json',
  'a+b(c).ts',
  '.gh/**',
  'a/**/c',
  '*',
  'x/{*,b}.json',
  '**',
];

const paths = [
  '.sandwright/config.json',
  '.sandwright/config.jsonc',
  'vitest.config.ts',
  'pkg/vitest.config.mts',
  'pkg/deep/vitest.config.ts',
  'vitest.config',
  '.eslintrc',
  '.eslintrc.json',
  'web/.eslintrc.cjs',
  'tsconfig.json',
  'tsconfig.build.json',
  'web/tsconfig.app.json',
  'scripts/check/a.sh',
  'scripts/check/deep/b.sh',
  'scripts/other.sh',
  'scripts/check',
  'scripts/sub/other.sh',
  'abc.ts',
  'abbc.ts',
  'a/c.ts',
  'ci.yml',
  '.gh/workflows/ci.yaml',
  'scripts/check/.x',
  '.gh/a/b.sh',
  'a/.b/c',
  '.x/vitest.config.ts',
  '.x',
  'x/.a.json',
  'ci.json',
  'src/fixtures/a.json',
  'src/x/y/fixtures/a.json',
  'src/fixtures/x/a.json',
  'a+b(c).ts',
  'aab(c).ts',
  'src/a.test.ts',
  'package.json',
];

describe('matchGlob', () => {
  it.each(globs.flatMap((glob) => paths.map((path) => [glob, path] as const)))(
    'matches %s against %s as node:path does',
    (glob, path) => {
      expect(matchGlob({ path, glob })).toBe(matchesGlob(path, glob));
    },
  );
});

describe('matchGlob with dot', () => {
  it('lets wildcards match names that start with a dot', () => {
    expect(matchGlob({ path: 'secrets/.key', glob: 'secrets/**', dot: true })).toBe(true);
    expect(matchGlob({ path: '.env', glob: '*', dot: true })).toBe(true);
    expect(matchGlob({ path: 'a/.b/c.ts', glob: 'a/*/c.ts', dot: true })).toBe(true);
  });

  it('keeps matching literally the rest', () => {
    expect(matchGlob({ path: 'secrets/.key', glob: 'secrets/*.pem', dot: true })).toBe(false);
    expect(matchGlob({ path: '.github/ci.yml', glob: '.github/**', dot: true })).toBe(true);
  });

  it('skips dot names by default', () => {
    expect(matchGlob({ path: 'secrets/.key', glob: 'secrets/**' })).toBe(false);
  });
});
