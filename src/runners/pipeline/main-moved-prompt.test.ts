import { mainMovedPrompt } from './main-moved-prompt.ts';

const run = { task: 'Sort the list.', checks: ['npm test'], base: 'origin/main' };

describe('mainMovedPrompt', () => {
  it('says main moved, names the conflicting files, and asks for the merge', () => {
    const prompt = mainMovedPrompt({ ...run, failure: { conflicts: ['src/a.ts', 'src/b.ts'] } });

    expect(prompt).toContain('Sort the list.');
    expect(prompt).toContain('## `origin/main` moved');
    expect(prompt).toContain('- `src/a.ts`\n- `src/b.ts`');
    expect(prompt).toContain("Run `git merge 'origin/main'`");
  });

  it('names the check that fails once main is merged in, with the end of its output', () => {
    const prompt = mainMovedPrompt({
      ...run,
      failure: { command: 'npm test', exitCode: 1, output: 'expected {{a}}\n' },
    });

    expect(prompt).toContain('`npm test` exited with 1');
    expect(prompt).toContain('expected { {a} }');
  });
});
