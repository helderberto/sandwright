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

  describe('eslint-suppressions.json', () => {
    const file_path = '/w/repo/eslint-suppressions.json';
    const entry = (count: number) => ({ 'a.ts': { 'no-x': { count } } });
    const current = JSON.stringify({ ...entry(2), 'b.ts': { 'no-x': { count: 1 } } });

    it('allows a write that only removes an entry', () => {
      const content = JSON.stringify(entry(2));

      expect(checkEdit({ cwd, current, input: { file_path, content } })).toBeNull();
    });

    it('refuses a write that adds an entry', () => {
      const content = JSON.stringify({ ...entry(2), 'c.ts': { 'no-x': { count: 1 } } });

      expect(checkEdit({ cwd, current, input: { file_path, content } })).toContain(
        'eslint-suppressions.json',
      );
    });

    it('refuses a write that raises a count', () => {
      const content = JSON.stringify({ ...entry(3), 'b.ts': { 'no-x': { count: 1 } } });

      expect(checkEdit({ cwd, current, input: { file_path, content } })).toContain(
        'eslint-suppressions.json',
      );
    });

    it('allows an edit that lowers a count', () => {
      const input = { file_path, old_string: '"count":2', new_string: '"count":1' };

      expect(checkEdit({ cwd, current, input })).toBeNull();
    });

    it('refuses a write when the current file is unknown', () => {
      expect(checkEdit({ cwd, input: { file_path, content: '{}' } })).toContain(
        'eslint-suppressions.json',
      );
    });

    it('still refuses a tightening write under .github/', () => {
      const input = { file_path: '/w/repo/.github/eslint-suppressions.json', content: '{}' };

      expect(checkEdit({ cwd, current, input })).toContain('.github/');
    });

    it('still refuses a tightening write to a path the checks guard', () => {
      const input = { file_path, content: '{}' };

      expect(
        checkEdit({ cwd, current, input, checkPaths: [file_path.slice(cwd.length + 1)] }),
      ).toContain('defines the checks');
    });

    it('still refuses a secret in a tightening write', () => {
      const content = JSON.stringify({ [`k=${fakeKey}`]: { 'no-x': { count: 1 } } });
      const before = JSON.stringify({ [`k=${fakeKey}`]: { 'no-x': { count: 2 } } });

      expect(checkEdit({ cwd, current: before, input: { file_path, content } })).toContain(
        'secret',
      );
    });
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
