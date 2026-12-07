import { it } from '#/test-support';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HOOK = fileURLToPath(new URL('hook.ts', import.meta.url));
const fakeKey = ['ghp', 'f'.repeat(36)].join('_');
const disable = ['eslint', 'disable'].join('-');

const runHook = (input: object) =>
  spawnSync(process.execPath, [HOOK], { input: JSON.stringify(input), encoding: 'utf8' });

const bash = (command: string) => ({
  tool_name: 'Bash',
  cwd: '/w/repo',
  tool_input: { command },
});

const write = ({ path, content }: { path: string; content: string }) => ({
  tool_name: 'Write',
  cwd: '/w/repo',
  tool_input: { file_path: path, content },
});

describe('the PreToolUse guard hook', () => {
  it.each([
    [bash('git commit --no-verify -m x'), '--no-verify'],
    [bash('git push origin HEAD'), 'git push'],
    [bash('gh pr create'), '`gh`'],
    [bash('rm -rf /'), 'rm -rf'],
    [write({ path: '/w/repo/CHANGELOG.md', content: 'x' }), 'changes/<issue>-<section>.md'],
    [write({ path: '/w/repo/.github/ci.yml', content: 'x' }), '.github/'],
    [write({ path: '/w/repo/eslint-suppressions.json', content: '{}' }), 'eslint-suppressions'],
    [write({ path: '/w/repo/a.ts', content: `// ${disable}\n` }), disable],
    [write({ path: '/w/repo/a.ts', content: `const t = '${fakeKey}';` }), 'secret'],
  ])('refuses with exit 2 and a reason: %j', (input, reason) => {
    const result = runHook(input);

    expect(result.status).toBe(2);
    expect(result.stderr).toContain(reason);
  });

  it.each([
    bash('npm test'),
    bash('git commit -m x'),
    write({ path: '/w/repo/changes/1-added.md', content: 'x' }),
    { tool_name: 'Read', cwd: '/w/repo', tool_input: { file_path: '/w/repo/CHANGELOG.md' } },
  ])('allows with exit 0: %j', (input) => {
    const result = runHook(input);

    expect(result.status).toBe(0);
    expect(result.stderr).toBe('');
  });
});
