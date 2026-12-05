import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { it } from '#/test-support';
import { createHostGit } from './host-git.ts';

const AUTHOR = {
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@t',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@t',
};

const git = (cwd: string, args: readonly string[]) =>
  execFileSync('git', [...args], { cwd, encoding: 'utf8', env: { ...process.env, ...AUTHOR } });

// A script that leaves a file behind when git runs it.
const tripwire = ({ dir, name }: { dir: string; name: string }) => {
  const script = join(dir, name);
  writeFileSync(script, `#!/bin/sh\ntouch "${script}.ran"\n`);
  chmodSync(script, 0o755);
  return script;
};

// A repo whose config asks git to run a program on status and a hook on every ref change.
const trappedRepo = (tempDir: string) => {
  const repo = join(tempDir, 'app');
  mkdirSync(repo);
  git(repo, ['init', '-q', '-b', 'main']);
  git(repo, ['commit', '-q', '--allow-empty', '-m', 'first']);
  git(repo, ['branch', 'sandwright/old']);
  const fsmonitor = tripwire({ dir: tempDir, name: 'fsmonitor' });
  const hooks = join(tempDir, 'hooks');
  mkdirSync(hooks);
  const hook = tripwire({ dir: hooks, name: 'reference-transaction' });
  git(repo, ['config', 'core.fsmonitor', fsmonitor]);
  git(repo, ['config', 'core.hooksPath', hooks]);
  return { repo, ran: { fsmonitor: `${fsmonitor}.ran`, hook: `${hook}.ran` } };
};

describe('createHostGit', () => {
  it("never runs the repo's fsmonitor program", async ({ tempDir }) => {
    const { repo, ran } = trappedRepo(tempDir);

    await createHostGit(repo)(['status', '--porcelain']);

    expect(existsSync(ran.fsmonitor)).toBe(false);
  });

  it("never runs the repo's hooks", async ({ tempDir }) => {
    const { repo, ran } = trappedRepo(tempDir);

    await createHostGit(repo)(['branch', '-D', 'sandwright/old']);

    expect(git(repo, ['branch', '--list', 'sandwright/old'])).toBe('');
    expect(existsSync(ran.hook)).toBe(false);
  });

  it('names the git command, not its safety options, when it fails', async ({ tempDir }) => {
    const { repo } = trappedRepo(tempDir);

    await expect(createHostGit(repo)(['branch', '-D', 'nope'])).rejects.toThrow(
      /^git branch -D failed/,
    );
  });
});
