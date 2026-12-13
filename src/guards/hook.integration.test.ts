import { it } from '#/test-support';
import { spawnSync } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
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
    [bash('echo x > .github/workflows/ci.yml'), 'final message'],
    [bash('echo x >> CHANGELOG.md'), 'changes/<issue>-<section>.md'],
    [bash('echo x | tee eslint-suppressions.json'), 'eslint-suppressions'],
    [bash("sed -i 's/a/b/' .github/workflows/ci.yml"), '.github/'],
    [bash("perl -pi -e 's/a/b/' CHANGELOG.md"), 'changes/<issue>-<section>.md'],
    [bash('cp /tmp/x eslint-suppressions.json'), 'eslint-suppressions'],
    [bash('mv /tmp/x .github/workflows/ci.yml'), '.github/'],
    [bash('rm CHANGELOG.md'), 'changes/<issue>-<section>.md'],
    [bash('install /tmp/x .github/x'), '.github/'],
    [bash('ln -s /tmp/x eslint-suppressions.json'), 'eslint-suppressions'],
    [bash('git checkout -- .github/workflows/ci.yml'), '.github/'],
    [bash('git restore CHANGELOG.md'), 'changes/<issue>-<section>.md'],
    [bash(`python -c "open('eslint-suppressions.json', 'w')"`), 'eslint-suppressions'],
    [bash(`node -e "require('fs').rmSync('.github', { recursive: true })"`), '.github/'],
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
    bash('cat CHANGELOG.md eslint-suppressions.json'),
    bash('grep -r node .github/'),
    bash('git diff -- .github/ CHANGELOG.md'),
    write({ path: '/w/repo/changes/1-added.md', content: 'x' }),
    { tool_name: 'Read', cwd: '/w/repo', tool_input: { file_path: '/w/repo/CHANGELOG.md' } },
  ])('allows with exit 0: %j', (input) => {
    const result = runHook(input);

    expect(result.status).toBe(0);
    expect(result.stderr).toBe('');
  });

  describe('in a repo whose checks run vitest', () => {
    const inRepo = async (tempDir: string) => {
      await mkdir(join(tempDir, '.sandwright'));
      await writeFile(
        join(tempDir, '.sandwright', 'config.json'),
        JSON.stringify({ checks: ['npm test'], checkGuard: ['scripts/check/**'] }),
      );
      await writeFile(
        join(tempDir, 'package.json'),
        JSON.stringify({ scripts: { test: 'vitest run' } }),
      );
      return (file: string) =>
        runHook({
          tool_name: 'Edit',
          cwd: tempDir,
          tool_input: { file_path: join(tempDir, file), old_string: 'a', new_string: 'b' },
        });
    };

    it.for(['.sandwright/config.json', 'vitest.config.ts', 'scripts/check/run.sh'])(
      'refuses an edit to the check file %s, with the reason',
      async (file, { tempDir }) => {
        const result = (await inRepo(tempDir))(file);

        expect(result.status).toBe(2);
        expect(result.stderr).toContain('defines the checks');
        expect(result.stderr).toContain('<proposal>');
      },
    );

    it.for(['src/a.test.ts', 'eslint.config.js', 'package.json'])(
      'allows an edit to %s',
      async (file, { tempDir }) => {
        expect((await inRepo(tempDir))(file).status).toBe(0);
      },
    );
  });

  describe('with an eslint-suppressions.json on disk', () => {
    const OLD = JSON.stringify({
      'a.ts': { 'no-x': { count: 2 } },
      'b.ts': { 'no-y': { count: 1 } },
    });

    const inRepo = async (tempDir: string) => {
      await writeFile(join(tempDir, 'eslint-suppressions.json'), OLD);
      return (tool_input: object, tool_name = 'Write') =>
        runHook({
          tool_name,
          cwd: tempDir,
          tool_input: { file_path: join(tempDir, 'eslint-suppressions.json'), ...tool_input },
        });
    };

    it('allows a write that removes an entry', async ({ tempDir }) => {
      const content = JSON.stringify({ 'a.ts': { 'no-x': { count: 2 } } });

      expect((await inRepo(tempDir))({ content }).status).toBe(0);
    });

    it('allows an edit that lowers a count', async ({ tempDir }) => {
      const edit = { old_string: '"count":2', new_string: '"count":1' };

      expect((await inRepo(tempDir))(edit, 'Edit').status).toBe(0);
    });

    it('refuses a write that adds an entry', async ({ tempDir }) => {
      const content = JSON.stringify({ ...JSON.parse(OLD), 'c.ts': { 'no-z': { count: 1 } } });
      const result = (await inRepo(tempDir))({ content });

      expect(result.status).toBe(2);
      expect(result.stderr).toContain('eslint-suppressions');
    });

    it('refuses an edit that raises a count', async ({ tempDir }) => {
      const edit = { old_string: '"count":2', new_string: '"count":5' };

      expect((await inRepo(tempDir))(edit, 'Edit').status).toBe(2);
    });

    it('refuses a shell write, which the publish hold checks instead', async ({ tempDir }) => {
      const result = (await inRepo(tempDir))(
        { command: 'echo {} > eslint-suppressions.json' },
        'Bash',
      );

      expect(result.status).toBe(2);
    });

    it('refuses a write when the file is not on disk', ({ tempDir }) => {
      const result = runHook({
        tool_name: 'Write',
        cwd: tempDir,
        tool_input: { file_path: join(tempDir, 'eslint-suppressions.json'), content: '{}' },
      });

      expect(result.status).toBe(2);
    });
  });
});
