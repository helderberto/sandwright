import { mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { createSandbox } from '@ai-hero/sandcastle';
import { claudeCode } from '#/agents';
import { loginHomeOf } from '#/host-setup';
import type { Job } from '#/shared';
import { sandcastleSandbox } from './sandcastle-sandbox.ts';

vi.mock('@ai-hero/sandcastle', async (importOriginal) => ({
  ...(await importOriginal<object>()),
  createSandbox: vi.fn(),
}));

const stage = mkdtempSync(join(tmpdir(), 'sandbox-test-'));
const claudeHome = join(stage, 'claude-home');
mkdirSync(loginHomeOf({ claudeHome, branch: 'sandwright/a-s1' }));
afterAll(() => {
  rmSync(stage, { recursive: true, force: true });
});

const job = {
  name: 'a',
  repo: '/w/repo',
  branch: 'sandwright/a-s1',
  model: 'claude-opus-5-5',
  logPath: '/logs/a.log',
  skillsDir: null,
  claudeHome,
  toolchainMounts: [],
  setup: [],
  checks: [],
  copyToWorktree: ['node_modules'],
  env: {},
  sandbox: 'seatbelt',
} as unknown as Job;

const sandcastleSession = () => ({
  exec: vi.fn(async () => ({ exitCode: 0, stdout: 'out', stderr: '' })),
  run: vi.fn(async () => ({ iterations: [], commits: [], stdout: 'said' })),
  close: vi.fn(async () => ({ preservedWorktreePath: undefined })),
});

const settings = { extraArgs: [], config: {} };

describe('sandcastleSandbox', () => {
  it("creates the job's branch in the repo with its copied files", async () => {
    vi.mocked(createSandbox).mockResolvedValue(sandcastleSession() as never);

    await sandcastleSandbox.create({ job, secrets: {} });

    expect(createSandbox).toHaveBeenCalledWith(
      expect.objectContaining({
        branch: 'sandwright/a-s1',
        cwd: '/w/repo',
        copyToWorktree: ['node_modules'],
      }),
    );
  });

  it('execs commands in the Sandcastle session and closes it', async () => {
    const session = sandcastleSession();
    vi.mocked(createSandbox).mockResolvedValue(session as never);

    const sandbox = await sandcastleSandbox.create({ job, secrets: {} });

    expect(await sandbox.exec('ls', { stdin: 'x' })).toEqual({
      exitCode: 0,
      stdout: 'out',
      stderr: '',
    });
    expect(session.exec).toHaveBeenCalledWith('ls', { stdin: 'x' });
    await sandbox.close();
    expect(session.close).toHaveBeenCalledOnce();
  });

  it('runs a pass with the job name, a log in its file and the completion signals', async () => {
    const session = sandcastleSession();
    vi.mocked(createSandbox).mockResolvedValue(session as never);
    const signal = new AbortController().signal;

    const sandbox = await sandcastleSandbox.create({ job, secrets: {} });
    const result = await sandbox.run({
      agent: claudeCode,
      settings,
      prompt: 'Go',
      maxIterations: 2,
      completionSignal: ['DONE'],
      signal,
      trackActivity: vi.fn(),
    });

    expect(result.stdout).toBe('said');
    expect(session.run).toHaveBeenCalledWith(
      expect.objectContaining({
        prompt: 'Go',
        maxIterations: 2,
        name: 'a',
        completionSignal: ['DONE'],
        logging: expect.objectContaining({ type: 'file', path: '/logs/a.log' }),
        signal,
      }),
    );
  });
});
