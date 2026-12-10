import { mkdir, readFile, stat, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { claudeCode, codex } from '#/agents';
import { loginHomeOf } from '#/host-setup';
import type { Job, RunContext } from '#/shared';
import { fakeSandbox, it } from '#/test-support';
import { COMPLETE_SIGNAL } from './parse-blocked.ts';
import { createRunner } from './runner.ts';
import { trackPass, trackPassEnd, trackReview } from './scripted-session.ts';

const jwt = (claims: object) =>
  [
    Buffer.from('{}').toString('base64url'),
    Buffer.from(JSON.stringify(claims)).toString('base64url'),
    's',
  ].join('.');

const login = ({
  refreshedAt,
  refresh,
  account = 'acct-1',
}: {
  refreshedAt: string;
  refresh: string;
  account?: string;
}) =>
  JSON.stringify({
    tokens: {
      id_token: jwt({ sub: 'u1', exp: Date.parse(refreshedAt) / 1000 }),
      access_token: jwt({ sub: 'u1', exp: Date.parse(refreshedAt) / 1000 }),
      refresh_token: [refresh, 'x'.repeat(12)].join('_'),
      account_id: account,
    },
    last_refresh: refreshedAt,
  });

const STAGED = login({ refreshedAt: '2026-12-01T10:00:00Z', refresh: 'staged' });
const ROTATED = login({ refreshedAt: '2026-12-05T10:00:00Z', refresh: 'rotated' });
const READ_AUTH = 'cat "$HOME/.codex/auth.json" 2>/dev/null';

const setup = async (dir: string) => {
  const home = join(dir, 'home');
  await mkdir(join(home, '.codex'), { recursive: true });
  await writeFile(join(home, '.codex', 'auth.json'), STAGED, { mode: 0o644 });
  const brief = join(dir, 'brief.md');
  await writeFile(brief, 'Do the thing');
  const job = {
    name: 'r',
    brief,
    branch: 'sandwright/r-s1',
    model: '',
    maxIterations: 3,
    logPath: join(dir, 'r.log'),
    skillsDir: null,
    claudeHome: join(dir, 'claude-home'),
    loginHome: home,
    checks: [],
    promptArgs: {},
    issue: null,
    pull: null,
    review: false,
    failFirst: null,
  } as unknown as Job;
  return { home, job };
};

const context = (): RunContext => ({
  signal: new AbortController().signal,
  trackPass,
  trackPassEnd,
  trackCheck: async () => {},
  trackWait: async () => {},
  trackReview,
  trackActivity: () => {},
});

const gates = (dir: string) => ({
  checkSlots: { dir: join(dir, 'slots'), max: 1, intervalMs: 5 },
  load: { maxLoad: 8, read: () => 0, intervalMs: 5 },
});

const finished = {
  iterations: [{}],
  commits: [{}],
  completionSignal: COMPLETE_SIGNAL,
  stdout: '',
} as const;

describe('a run with a plan login', () => {
  it('stages the login for the sandbox, writes back what the run rotated, and drops the staged copy', async ({
    tempDir,
  }) => {
    const { home, job } = await setup(tempDir);
    const { sandbox, session } = fakeSandbox({
      commands: { 'git rev-parse HEAD': { stdout: 'abc\n' }, [READ_AUTH]: { stdout: ROTATED } },
      passes: [finished],
    });
    const stagedAtCreate = vi.fn<(content: string) => void>();
    sandbox.create.mockImplementation(async () => {
      stagedAtCreate(await readFile(join(loginHomeOf(job), '.codex', 'auth.json'), 'utf8'));
      return session;
    });

    await createRunner({ sandbox, agent: codex, secrets: {}, gates: gates(tempDir) })(
      job,
      context(),
    );

    expect(stagedAtCreate).toHaveBeenCalledWith(STAGED);
    const host = join(home, '.codex', 'auth.json');
    expect(await readFile(host, 'utf8')).toBe(ROTATED);
    expect(((await stat(host)).mode & 0o777).toString(8)).toBe('600');
    await expect(stat(loginHomeOf(job))).rejects.toThrow();
    expect(await readFile(job.logPath, 'utf8')).toContain('wrote back ChatGPT plan login');
    expect(await readFile(job.logPath, 'utf8')).not.toContain('rotated');
  });

  it("stages the reviewer agent's login too when it differs from the author's", async ({
    tempDir,
  }) => {
    const { job } = await setup(tempDir);
    const reviewed = { ...job, review: true, reviewAgent: 'codex', reviewModel: 'm' } as const;
    const { sandbox, session } = fakeSandbox({
      commands: { 'git rev-parse HEAD': { stdout: 'abc\n' } },
      passes: [finished],
    });
    const stagedAtCreate = vi.fn<(content: string) => void>();
    sandbox.create.mockImplementation(async () => {
      stagedAtCreate(await readFile(join(loginHomeOf(job), '.codex', 'auth.json'), 'utf8'));
      return session;
    });

    await createRunner({ sandbox, agent: claudeCode, secrets: {}, gates: gates(tempDir) })(
      reviewed,
      context(),
    );

    expect(stagedAtCreate).toHaveBeenCalledWith(STAGED);
  });

  it('keeps the host login when the run only left it as staged, and still drops the copy when the run fails', async ({
    tempDir,
  }) => {
    const { home, job } = await setup(tempDir);
    const { sandbox, session } = fakeSandbox({
      commands: { 'git rev-parse HEAD': { stdout: 'abc\n' }, [READ_AUTH]: { stdout: STAGED } },
    });
    session.run.mockRejectedValue(new Error('agent crashed'));

    await expect(
      createRunner({ sandbox, agent: codex, secrets: {}, gates: gates(tempDir) })(job, context()),
    ).rejects.toThrow('agent crashed');

    expect(await readFile(join(home, '.codex', 'auth.json'), 'utf8')).toBe(STAGED);
    await expect(stat(loginHomeOf(job))).rejects.toThrow();
  });

  it('drops the staged copy when the sandbox never starts', async ({ tempDir }) => {
    const { job } = await setup(tempDir);
    const { sandbox } = fakeSandbox();
    sandbox.create.mockRejectedValue(new Error('no sandbox'));

    await expect(
      createRunner({ sandbox, agent: codex, secrets: {}, gates: gates(tempDir) })(job, context()),
    ).rejects.toThrow('no sandbox');

    await expect(stat(loginHomeOf(job))).rejects.toThrow();
  });

  it('logs a failed write-back without a token and does not fail the run', async ({ tempDir }) => {
    const { job } = await setup(tempDir);
    const { sandbox, session } = fakeSandbox({
      commands: { 'git rev-parse HEAD': { stdout: 'abc\n' } },
      passes: [finished],
    });
    session.exec.mockImplementation(async (command) => {
      if (command === READ_AUTH) {
        throw new Error(`boom ${ROTATED}`);
      }
      return { exitCode: 0, stdout: command === 'git rev-parse HEAD' ? 'abc\n' : '', stderr: '' };
    });

    await createRunner({ sandbox, agent: codex, secrets: {}, gates: gates(tempDir) })(
      job,
      context(),
    );

    const log = await readFile(job.logPath, 'utf8');
    expect(log).toContain('could not write back the login files');
    expect(log).not.toContain('rotated');
  });

  it('refuses, and says so without a token, a newer login for another account', async ({
    tempDir,
  }) => {
    const { home, job } = await setup(tempDir);
    const other = login({
      refreshedAt: '2026-12-05T10:00:00Z',
      refresh: 'other',
      account: 'acct-2',
    });
    const { sandbox } = fakeSandbox({
      commands: { 'git rev-parse HEAD': { stdout: 'abc\n' }, [READ_AUTH]: { stdout: other } },
      passes: [finished],
    });

    await createRunner({ sandbox, agent: codex, secrets: {}, gates: gates(tempDir) })(
      job,
      context(),
    );

    expect(await readFile(join(home, '.codex', 'auth.json'), 'utf8')).toBe(STAGED);
    const log = await readFile(job.logPath, 'utf8');
    expect(log).toContain('could not write back the login files');
    expect(log).toContain('besides the tokens');
    expect(log).not.toContain('other');
  });
});
