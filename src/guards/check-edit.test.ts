import { checkEdit } from './check-edit.ts';

const cwd = '/w/repo';
const fakeKey = ['sk', 'live', 'f'.repeat(24)].join('_');
const disable = ['eslint', 'disable'].join('-');

describe('checkEdit', () => {
  it.each([
    ['/w/repo/CHANGELOG.md', 'changes/<issue>-<section>.md'],
    ['/w/repo/.github/workflows/ci.yml', '.github/'],
    ['/w/repo/eslint-suppressions.json', 'eslint-suppressions.json'],
  ])('refuses a write to %s', (path, rule) => {
    expect(checkEdit({ cwd, input: { file_path: path, content: 'x' } })).toContain(rule);
  });

  it('tells the agent to propose a .github/ change in its final message', () => {
    expect(
      checkEdit({ cwd, input: { file_path: '/w/repo/.github/workflows/ci.yml', content: 'x' } }),
    ).toContain('<proposal>');
  });

  it.each(['.sandwright/config.json', 'vitest.config.ts', 'pkg/tsconfig.build.json'])(
    'refuses a write to the check file %s, and says to propose it',
    (file) => {
      expect(
        checkEdit({
          cwd,
          input: { file_path: `/w/repo/${file}`, content: 'x' },
          checkPaths: ['.sandwright/config.json', '**/vitest.config.*', '**/tsconfig*.json'],
        }),
      ).toMatch(/defines the checks[\s\S]*<proposal>/);
    },
  );

  it('allows a write to a test file', () => {
    expect(
      checkEdit({
        cwd,
        input: { file_path: '/w/repo/src/a.test.ts', content: 'x' },
        checkPaths: ['.sandwright/config.json', '**/vitest.config.*'],
      }),
    ).toBeNull();
  });

  it('refuses a write that adds an eslint disable comment', () => {
    expect(
      checkEdit({
        cwd,
        input: { file_path: '/w/repo/a.ts', content: `// ${disable}-next-line\n` },
      }),
    ).toContain(disable);
  });

  it('refuses an edit that adds an eslint disable comment', () => {
    expect(
      checkEdit({
        cwd,
        input: { file_path: '/w/repo/a.ts', old_string: 'a', new_string: `/* ${disable} */ a` },
      }),
    ).toContain(disable);
  });

  it('allows an edit that keeps an eslint disable comment already there', () => {
    const line = `// ${disable}-next-line\nconst a = 1;`;

    expect(
      checkEdit({
        cwd,
        input: { file_path: '/w/repo/a.ts', old_string: line, new_string: `${line}\n` },
      }),
    ).toBeNull();
  });

  it('refuses a multi-edit that adds a token-shaped string', () => {
    expect(
      checkEdit({
        cwd,
        input: {
          file_path: '/w/repo/a.ts',
          edits: [{ old_string: 'a', new_string: `const key = '${fakeKey}';` }],
        },
      }),
    ).toContain('secret');
  });

  it('refuses a write with a token-shaped string', () => {
    expect(
      checkEdit({ cwd, input: { file_path: '/w/repo/a.ts', content: `KEY=${fakeKey}` } }),
    ).toContain('secret');
  });

  it.each([
    { file_path: '/w/repo/changes/116-added.md', content: 'New guard.' },
    { file_path: '/w/repo/src/a.ts', old_string: 'a', new_string: 'b' },
    { file_path: '/w/repo/docs/github.md', content: 'x' },
  ])('allows $file_path', (input) => {
    expect(checkEdit({ cwd, input })).toBeNull();
  });
});
