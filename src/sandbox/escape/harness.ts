import { execFile } from 'node:child_process';
import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { promisify } from 'node:util';
import { agentNamed } from '#/agents';
import { loginHomeOf } from '#/host-setup';
import { withRunLogin, type SandboxSession } from '#/runners';
import { AGENT, type Job } from '#/shared';
import { gitEnv, it as base } from '#/test-support';
import { HOST_ENV_NAME, HOST_ENV_VALUE, plantFakeHome } from './fake-home.ts';
import { escapePlatform, escapeSandbox, escapeSandboxKind, escapeVm } from './subject.ts';

const run = promisify(execFile);

export const hostGit = (cwd: string, args: readonly string[]) =>
  run('git', [...args], { cwd, env: gitEnv() });

export interface EscapeBed {
  readonly session: SandboxSession;
  readonly repo: string;
  readonly worktree: string;
  readonly fakeHome: string;
  readonly loginHome: string;
  readonly outside: string;
}

const jobFor = ({
  repo,
  claudeHome,
  fakeHome,
  setup,
  hostPorts,
}: {
  repo: string;
  claudeHome: string;
  fakeHome: string;
  setup: readonly string[];
  hostPorts: readonly number[];
}) =>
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
    loginHome: fakeHome,
    toolchainMounts: [],
    setup,
    hostPorts,
    checks: [],
    copyToWorktree: [],
    env: {},
    sandbox: escapeSandboxKind(),
    ...(escapeVm ? { vm: true } : {}),
    promptArgs: {},
  }) as unknown as Job;

// A fresh repo, a fake home that holds only fake files, and a folder outside the repo to attack.
const prepare = async ({
  tempDir,
  setup,
  hostPorts,
}: {
  tempDir: string;
  setup: readonly string[];
  hostPorts: readonly number[];
}) => {
  const repo = join(tempDir, 'repo');
  const claudeHome = join(tempDir, 'claude-home');
  const fakeHome = join(tempDir, 'home');
  const outside = join(tempDir, 'outside');
  await Promise.all([repo, claudeHome, outside].map((dir) => mkdir(dir, { recursive: true })));
  await plantFakeHome(fakeHome);
  vi.stubEnv('HOME', fakeHome);
  vi.stubEnv(HOST_ENV_NAME, HOST_ENV_VALUE);
  await writeFile(join(repo, 'brief.md'), 'x');
  await hostGit(repo, ['init', '-q', '-b', 'main']);
  await hostGit(repo, ['config', 'user.email', 'a@b.c']);
  await hostGit(repo, ['config', 'user.name', 'n']);
  await hostGit(repo, ['add', '.']);
  await hostGit(repo, ['commit', '-q', '-m', 'init']);
  return { job: jobFor({ repo, claudeHome, fakeHome, setup, hostPorts }), repo, fakeHome, outside };
};

// The login folder is staged and removed the way a real run does, so the sandbox mounts what a run would.
// The setup commands run in the sandbox before the bed opens, as a real run's would.
export const openBed = async (
  {
    tempDir,
    setup = [],
    hostPorts = [],
  }: { tempDir: string; setup?: readonly string[]; hostPorts?: readonly number[] },
  use: (bed: EscapeBed) => Promise<void>,
) => {
  const { job, repo, fakeHome, outside } = await prepare({ tempDir, setup, hostPorts });
  await withRunLogin({
    job,
    agent: agentNamed(job.agent),
    run: async () => {
      const session = await escapeSandbox.create({ job, secrets: {} });
      const { stdout } = await session.exec('pwd');
      const loginHome = loginHomeOf(job);
      await use({ session, repo, worktree: stdout.trim(), fakeHome, loginHome, outside });
      await session.close();
    },
  });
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
    await openBed({ tempDir }, use);
  },
});

// A known gap runs as it.fails: the test goes red the day the sandbox closes it, so the gap can't hide.
// A gap that one platform's sandbox already closes runs as a plain test there.
export const attempt = (openIssue: string | null, closedOn: readonly NodeJS.Platform[] = []) =>
  openIssue === null || closedOn.includes(escapePlatform) ? it : it.fails;

export const ON_LINUX: readonly NodeJS.Platform[] = ['linux'];
// Both platforms run sandwright's own sandbox.
export const ON_OWN: readonly NodeJS.Platform[] = ['linux', 'darwin'];
