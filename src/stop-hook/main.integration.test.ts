import { execFileSync, spawnSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { it } from '#/test-support';
import { STOP_HOOK_DIR, hookSettings } from './hook-settings.ts';

const GIT_ENV = {
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@t',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@t',
};

const git = ({ repo, args }: { repo: string; args: readonly string[] }) =>
  execFileSync('git', args, { cwd: repo, env: { ...process.env, ...GIT_ENV }, encoding: 'utf8' });

const repoWithChange = (repo: string) => {
  git({ repo, args: ['init', '-q'] });
  git({ repo, args: ['commit', '-q', '--allow-empty', '-m', 'base'] });
  writeFileSync(join(repo, 'a.ts'), 'export const a = 1;\n');
};

const runHook = ({
  repo,
  checks,
  input = {},
  env = {},
}: {
  repo: string;
  checks: readonly string[];
  input?: object;
  env?: Readonly<Record<string, string>>;
}) => {
  const base = git({ repo, args: ['rev-parse', 'HEAD'] }).trim();
  const command = hookSettings({ checks, base }).hooks.Stop[0]?.hooks[0]?.command ?? '';
  const result = spawnSync(
    process.execPath,
    [join(STOP_HOOK_DIR, 'main.ts'), command.split(' ').at(-1) ?? ''],
    { cwd: repo, input: JSON.stringify(input), env: { ...process.env, ...env }, encoding: 'utf8' },
  );
  return { exitCode: result.status, stderr: result.stderr };
};

describe('stop hook', () => {
  it('exits 0 when the checks pass', async ({ tempDir }) => {
    repoWithChange(tempDir);

    expect(runHook({ repo: tempDir, checks: ['true'] })).toEqual({ exitCode: 0, stderr: '' });
  });

  it('exits 2 with the output on stderr when a check fails', async ({ tempDir }) => {
    repoWithChange(tempDir);

    const result = runHook({ repo: tempDir, checks: ['true', 'echo broken >&2; exit 1'] });

    expect(result.exitCode).toBe(2);
    expect(result.stderr).toContain('exited with 1');
    expect(result.stderr).toContain('broken');
  });

  it('exits 0 when the same failure repeats with stop_hook_active', async ({ tempDir }) => {
    repoWithChange(tempDir);
    const checks = ['echo "broken after $$ ms"; exit 1'];

    expect(runHook({ repo: tempDir, checks }).exitCode).toBe(2);
    expect(runHook({ repo: tempDir, checks, input: { stop_hook_active: true } }).exitCode).toBe(0);
  });

  it('runs nothing when no file changed', async ({ tempDir }) => {
    git({ repo: tempDir, args: ['init', '-q'] });
    git({ repo: tempDir, args: ['commit', '-q', '--allow-empty', '-m', 'base'] });

    expect(runHook({ repo: tempDir, checks: ['exit 1'] }).exitCode).toBe(0);
  });

  it('drops the git variables before it runs anything', async ({ tempDir }) => {
    repoWithChange(tempDir);

    const result = runHook({
      repo: tempDir,
      checks: ['test -z "$GIT_DIR$GIT_WORK_TREE$GIT_INDEX_FILE" && git status >/dev/null'],
      env: { GIT_DIR: '/nowhere/.git', GIT_WORK_TREE: '/nowhere', GIT_INDEX_FILE: '/nowhere/i' },
    });

    expect(result).toEqual({ exitCode: 0, stderr: '' });
  });
});
