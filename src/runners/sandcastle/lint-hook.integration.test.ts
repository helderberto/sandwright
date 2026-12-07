import { it } from '#/test-support';
import { spawn } from 'node:child_process';
import { mkdir, readFile, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { LINT_HOOK_COMMAND } from './lint-hook.ts';

const ESLINT_BIN = join(process.cwd(), 'node_modules/eslint/bin/eslint.js');

const ESLINT_CONFIG = [
  'export default [',
  "  { ignores: ['ignored/**'] },",
  "  { rules: { 'no-undef': 'error', 'prefer-const': 'error' } },",
  '];',
  '',
].join('\n');

const runHook = ({ dir, file }: { dir: string; file: string }) =>
  new Promise<{ code: number | null; stderr: string }>((resolve) => {
    const child = spawn('sh', ['-c', LINT_HOOK_COMMAND], {
      env: { ...process.env, CLAUDE_PROJECT_DIR: dir },
    });
    const chunks: Buffer[] = [];
    child.stderr.on('data', (chunk: Buffer) => chunks.push(chunk));
    child.on('close', (code) => resolve({ code, stderr: Buffer.concat(chunks).toString() }));
    // The hook may exit before it reads stdin. The broken pipe is not what these tests check.
    child.stdin.on('error', () => undefined);
    child.stdin.end(JSON.stringify({ tool_name: 'Edit', tool_input: { file_path: file } }));
  });

const withEslint = async (dir: string) => {
  await mkdir(join(dir, 'node_modules/.bin'), { recursive: true });
  await symlink(ESLINT_BIN, join(dir, 'node_modules/.bin/eslint'));
  await writeFile(join(dir, 'eslint.config.mjs'), ESLINT_CONFIG);
};

describe('LINT_HOOK_COMMAND', () => {
  it('exits 2 with the errors --fix leaves on stderr', async ({ tempDir }) => {
    await withEslint(tempDir);
    const file = join(tempDir, 'a.js');
    await writeFile(file, 'let a = 1;\nexport const b = a + missing;\n');

    const { code, stderr } = await runHook({ dir: tempDir, file });

    expect(code).toBe(2);
    expect(stderr).toContain('no-undef');
    expect(stderr).not.toContain('prefer-const');
    await expect(readFile(file, 'utf8')).resolves.toContain('const a = 1;');
  });

  it('exits 0 on a clean file', async ({ tempDir }) => {
    await withEslint(tempDir);
    const file = join(tempDir, 'a.js');
    await writeFile(file, 'export const a = 1;\n');

    await expect(runHook({ dir: tempDir, file })).resolves.toEqual({ code: 0, stderr: '' });
  });

  it('exits 0 on a file the linter ignores', async ({ tempDir }) => {
    await withEslint(tempDir);
    await mkdir(join(tempDir, 'ignored'));
    const file = join(tempDir, 'ignored/a.js');
    await writeFile(file, 'export const b = missing;\n');

    await expect(runHook({ dir: tempDir, file })).resolves.toEqual({ code: 0, stderr: '' });
  });

  it('exits 0 in a project without a linter', async ({ tempDir }) => {
    const file = join(tempDir, 'a.js');
    await writeFile(file, 'export const b = missing;\n');

    await expect(runHook({ dir: tempDir, file })).resolves.toEqual({ code: 0, stderr: '' });
  });
});
