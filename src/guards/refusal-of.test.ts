import { checkEdit } from './check-edit.ts';
import { refusalOf } from './refusal-of.ts';

const hook = (file_path: string) =>
  checkEdit({ input: { file_path, content: '' }, cwd: '/work', checkPaths: ['vitest.config.*'] });

describe('refusalOf', () => {
  it.each([
    ['ci', '.github/workflows/ci.yml'],
    ['changelog', 'CHANGELOG.md'],
    ['checks', 'vitest.config.ts'],
    ['suppressions', 'eslint-suppressions.json'],
  ] as const)('says what the edit hook says for a changed %s file', (kind, file) => {
    expect(refusalOf({ kind, file })).toBe(hook(`/work/${file}`));
  });

  it('says the checks message for a script a check runs', () => {
    expect(refusalOf({ kind: 'script', file: 'unit' })).toBe(hook('/work/vitest.config.ts'));
  });
});
