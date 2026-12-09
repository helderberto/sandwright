import { execFile } from 'node:child_process';
import { chmod, mkdir, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { AGENT, SANDBOX, type Job } from '#/shared';
import { gitEnv, it } from '#/test-support';
import { sandwrightSandbox } from './sandwright-sandbox.ts';

const SCRIPT = '#!/bin/sh\necho agent-ran\n';

const bedIn = async (tempDir: string) => {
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

const execable = async ({ path, text }: { path: string; text: string }) => {
  await writeFile(path, text);
  await chmod(path, 0o755);
};

describe.runIf(process.platform === 'linux' || process.platform === 'darwin')(
  'an agent installed under the home folder',
  () => {
    it('runs from the sandbox when its default install symlinks into a versions folder', async ({
      tempDir,
    }) => {
      const { job, home } = await bedIn(tempDir);
      const versions = join(home, '.local', 'share', 'claude', 'versions');
      await mkdir(versions, { recursive: true });
      await mkdir(join(home, '.local', 'bin'), { recursive: true });
      await execable({ path: join(versions, '1.0.0'), text: SCRIPT });
      await symlink(join(versions, '1.0.0'), join(home, '.local', 'bin', 'claude'));
      vi.stubEnv('PATH', `${join(home, '.local', 'bin')}:${process.env.PATH}`);
      const session = await sandwrightSandbox.create({ job, secrets: {} });
      try {
        const result = await session.exec('claude');

        expect(result.stdout).toBe('agent-ran\n');
      } finally {
        await session.close();
      }
    });
  },
);
