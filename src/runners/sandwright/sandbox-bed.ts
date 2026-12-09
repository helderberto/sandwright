import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { AGENT, SANDBOX, type Job } from '#/shared';
import { gitEnv } from '#/test-support';

// A repo, a private home and a job for a sandbox test. HOME points at the private home.
export const bedIn = async (tempDir: string) => {
  const repo = join(tempDir, 'repo');
  const home = join(tempDir, 'home');
  const claudeHome = join(tempDir, 'claude-home');
  await Promise.all(
    [repo, home, claudeHome, `${claudeHome}-login-sandwright-b`].map((dir) =>
      mkdir(dir, { recursive: true }),
    ),
  );
  vi.stubEnv('HOME', home);
  await writeFile(join(repo, 'brief.md'), 'x');
  const git = (args: readonly string[]) =>
    promisify(execFile)('git', [...args], { cwd: repo, env: gitEnv() });
  await git(['init', '-q', '-b', 'main']);
  await git(['config', 'user.email', 'a@b.c']);
  await git(['config', 'user.name', 'n']);
  await git(['add', '.']);
  await git(['commit', '-q', '-m', 'init']);
  const job = {
    name: 'b',
    repo,
    brief: join(repo, 'brief.md'),
    branch: 'sandwright/b',
    agent: AGENT.claudeCode,
    model: 'm',
    maxIterations: 1,
    logPath: join(tempDir, 'b.log'),
    skillsDir: null,
    claudeHome,
    toolchainMounts: [],
    setup: [],
    checks: [],
    copyToWorktree: [],
    env: {},
    sandbox: SANDBOX.sandwright,
    promptArgs: {},
  } as unknown as Job;
  return { job, home };
};
