import { execFileSync } from 'node:child_process';
import { chmodSync, existsSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gitEnv, it } from '#/test-support';
import { createHostGit } from './host-git.ts';

const AUTHOR = {
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@t',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@t',
};

const git = (cwd: string, args: readonly string[]) =>
  execFileSync('git', [...args], { cwd, encoding: 'utf8', env: gitEnv(AUTHOR) });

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

  it("never runs a hook the repo's config defines", async ({ tempDir }) => {
    const { repo } = trappedRepo(tempDir);
    const configured = tripwire({ dir: tempDir, name: 'configured-hook' });
    git(repo, ['config', 'hook.trap.command', configured]);
    git(repo, ['config', 'hook.trap.event', 'reference-transaction']);
    git(repo, ['config', 'hook.dotted.name.command', configured]);
    git(repo, ['config', 'hook.dotted.name.event', 'reference-transaction']);

    await createHostGit(repo)(['branch', '-D', 'sandwright/old']);

    expect(existsSync(`${configured}.ran`)).toBe(false);
  });

  it('names the git command, not its safety options, when it fails', async ({ tempDir }) => {
    const { repo } = trappedRepo(tempDir);

    await expect(createHostGit(repo)(['branch', '-D', 'nope'])).rejects.toThrow(
      /^git branch -D failed/,
    );
  });

  it('acts on its own folder when a hook left GIT_DIR pointing at another repo', async ({
    tempDir,
  }) => {
    const { repo } = trappedRepo(tempDir);
    const outer = join(tempDir, 'outer');
    mkdirSync(outer);
    git(outer, ['init', '-q', '-b', 'main']);
    git(outer, ['commit', '-q', '--allow-empty', '-m', 'outer']);
    vi.stubEnv('GIT_DIR', join(outer, '.git'));

    await createHostGit(repo)(['branch', 'inner']);
    git(repo, ['branch', 'helper']);

    expect(git(repo, ['branch', '--list', 'inner', 'helper'])).toContain('helper');
    expect(git(repo, ['branch', '--list', 'inner'])).toContain('inner');
    expect(git(outer, ['branch', '--list'])).not.toMatch(/inner|helper/);
  });
});
