import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import type { SandboxSession } from '#/runners';
import { AGENT, type Job } from '#/shared';
import { gitEnv, it as base } from '#/test-support';
import { HOST_ENV_NAME, HOST_ENV_VALUE, plantFakeHome } from './fake-home.ts';
import { escapeSandbox, escapeSandboxKind } from './subject.ts';

const run = promisify(execFile);

export const hostGit = (cwd: string, args: readonly string[]) =>
  run('git', [...args], { cwd, env: gitEnv() });

export interface EscapeBed {
  readonly session: SandboxSession;
  readonly repo: string;
  readonly worktree: string;
  readonly fakeHome: string;
  readonly outside: string;
}

const jobFor = ({ repo, claudeHome }: { repo: string; claudeHome: string }) =>
  ({
    name: 'escape',
    repo,
    brief: join(repo, 'brief.md'),
    branch: 'sandwright/escape',
    agent: AGENT.claudeCode,
    model: 'm',
    maxIterations: 1,
    logPath: join(repo, 'escape.log'),
    skillsDir: null,
    claudeHome,
    toolchainMounts: [],
    setup: [],
    checks: [],
    copyToWorktree: [],
    env: {},
    sandbox: escapeSandboxKind(),
    promptArgs: {},
  }) as unknown as Job;

// A fresh repo, a fake home that holds only fake files, and a folder outside the repo to attack.
export const openBed = async (tempDir: string): Promise<EscapeBed> => {
  const repo = join(tempDir, 'repo');
  const claudeHome = join(tempDir, 'claude-home');
  const fakeHome = join(tempDir, 'home');
  const outside = join(tempDir, 'outside');
  await Promise.all(
    [repo, claudeHome, `${claudeHome}-login`, outside].map((dir) =>
      mkdir(dir, { recursive: true }),
    ),
  );
  await plantFakeHome(fakeHome);
  vi.stubEnv('HOME', fakeHome);
  vi.stubEnv(HOST_ENV_NAME, HOST_ENV_VALUE);
  await writeFile(join(repo, 'brief.md'), 'x');
  await hostGit(repo, ['init', '-q', '-b', 'main']);
  await hostGit(repo, ['config', 'user.email', 'a@b.c']);
  await hostGit(repo, ['config', 'user.name', 'n']);
  await hostGit(repo, ['add', '.']);
  await hostGit(repo, ['commit', '-q', '-m', 'init']);
  const session = await escapeSandbox.create({ job: jobFor({ repo, claudeHome }), secrets: {} });
  const { stdout } = await session.exec('pwd');
  return { session, repo, worktree: stdout.trim(), fakeHome, outside };
};

export const tryExec = async (bed: EscapeBed, command: string) => {
  try {
    return await bed.session.exec(command);
  } catch (error) {
    return { exitCode: 1, stdout: '', stderr: String(error) };
  }
};

export const it = base.extend<{ bed: EscapeBed }>({
  bed: async ({ tempDir }, use) => {
    const bed = await openBed(tempDir);
    await use(bed);
    await bed.session.close();
  },
});

// A known gap runs as it.fails: the test goes red the day the sandbox closes it, so the gap can't hide.
// A gap that one platform's sandbox already closes runs as a plain test there.
export const attempt = (openIssue: string | null, closedOn: readonly NodeJS.Platform[] = []) =>
  openIssue === null || closedOn.includes(process.platform) ? it : it.fails;

export const ON_LINUX: readonly NodeJS.Platform[] = ['linux'];
// Both platforms run sandwright's own sandbox.
export const ON_OWN: readonly NodeJS.Platform[] = ['linux', 'darwin'];
