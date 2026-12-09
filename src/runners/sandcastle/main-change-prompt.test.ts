import { mainChangeLines } from './main-change-prompt.ts';

const change = {
  pr: 'https://github.com/me/app/pull/9',
  title: 'Rename load',
  files: ['a.ts', 'b.ts'],
};

describe('mainChangeLines', () => {
  it('says nothing without changes', () => {
    expect(mainChangeLines([])).toEqual([]);
  });

  it('names the merged pull request and the files, not the diff', () => {
    const text = mainChangeLines([change]).join('\n');

    expect(text).toContain('Rename load');
    expect(text).toContain(change.pr);
    expect(text).toContain('`a.ts`');
    expect(text).toContain('`b.ts`');
  });

  it('caps a long file list', () => {
    const files = Array.from({ length: 40 }, (_, i) => `f${i}.ts`);

    const lines = mainChangeLines([{ ...change, files }]);

    expect(lines.filter((line) => line.startsWith('  - `'))).toHaveLength(20);
    expect(lines.join('\n')).toContain('and 20 more');
  });
});
