import { findSecretInDiff } from './find-secret-in-diff.ts';

const TOKEN = ['sk', 'live', 'f'.repeat(24)].join('_');

const diff = (added: string) =>
  [
    'diff --git a/src/a.ts b/src/a.ts',
    '--- a/src/a.ts',
    '+++ b/src/a.ts',
    '@@ -1,0 +2,1 @@',
    '+const a = 1;',
    'diff --git a/src/b.test.ts b/src/b.test.ts',
    '--- a/src/b.test.ts',
    '+++ b/src/b.test.ts',
    '@@ -3,2 +3,0 @@',
    '-const old = 1;',
    '-const older = 2;',
    '@@ -10 +8,2 @@',
    '+const b = 2;',
    `+${added}`,
  ].join('\n');

describe('findSecretInDiff', () => {
  it('names the file and line that adds a token', () => {
    expect(findSecretInDiff({ diff: diff(`const key = '${TOKEN}';`), secrets: [] })).toEqual({
      file: 'src/b.test.ts',
      line: 9,
    });
  });

  it('finds a secret it was given', () => {
    expect(
      findSecretInDiff({ diff: diff('x = plain-value-123'), secrets: ['plain-value-123'] }),
    ).toEqual({ file: 'src/b.test.ts', line: 9 });
  });

  it('finds nothing in a diff that adds a fake secret built from parts', () => {
    const joined = "const key = ['sk', 'live', 'f'.repeat(24)].join('_');";

    expect(findSecretInDiff({ diff: diff(joined), secrets: [] })).toBeNull();
  });

  it('ignores a removed token', () => {
    expect(
      findSecretInDiff({ diff: `+++ b/a.ts\n@@ -1 +0,0 @@\n-${TOKEN}`, secrets: [] }),
    ).toBeNull();
  });
});
