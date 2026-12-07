import { fakeExec, runRecord } from '#/test-support';
import { continueRun } from './continue-run.ts';

const branch = 'sandwright/fix-login-20261205-0930';
const id = runRecord().id;
const exists = { [`rev-parse --verify -q refs/heads/${branch}`]: 'abc123\n' };
const main = 'worktree /home/me/app\nHEAD 111\nbranch refs/heads/main';
const leftoverPath = `/home/me/app/.sandcastle/worktrees/${id}`;
const leftover = `worktree ${leftoverPath}\nHEAD 222\nbranch refs/heads/${branch}`;
const logPath = `/home/me/.local/state/sandwright/logs/continue-20261205-110203-${id}.log`;

const deps = ({
  record = runRecord({ status: 'incomplete' }),
  worktrees = [main],
  branchExists = true,
}: {
  record?: ReturnType<typeof runRecord>;
  worktrees?: readonly string[];
  branchExists?: boolean;
} = {}) => {
  const git = fakeExec({
    ...(branchExists ? exists : {}),
    'worktree list --porcelain': worktrees.join('\n\n'),
  });
  return {
    readRecord: vi.fn(async () => record),
    git: vi.fn(() => git),
    logsDir: '/home/me/.local/state/sandwright/logs',
    spawnRun: vi.fn(async () => 5150),
    lockStart: vi.fn(async (): Promise<string | null> => `/control/${id}.starting`),
    unlockStart: vi.fn(async () => {}),
    fileExists: () => true,
    now: () => new Date('2026-12-05T11:02:03.000Z'),
  };
};

describe('continueRun', () => {
  it('starts a run on the same branch, with more iterations, to pick up where it stopped', async () => {
    const fakes = deps();

    const result = await continueRun({ runId: id }, fakes);

    expect(fakes.git).toHaveBeenCalledWith('/home/me/app');
    expect(fakes.spawnRun).toHaveBeenCalledWith({
      repo: '/home/me/app',
      argv: [
        'run',
        '/home/me/app/.sandwright/briefs/fix-login.md',
        '--repo',
        '/home/me/app',
        '--model',
        'claude-opus-5-5',
        '--sandbox',
        'bwrap',
        '--iterations',
        '10',
        '--branch',
        branch,
      ],
      logPath,
      startLock: `/control/${id}.starting`,
      lineage: { kind: 'continue', runId: id },
    });
    expect(result).toEqual({
      ok: true,
      pid: 5150,
      logPath,
      message: `Continuing ${id} on ${branch} with up to 10 more iterations: sandwright run started as pid 5150. Its output: ${logPath}`,
    });
  });

  it('continues a blocked run, as a failed one', async () => {
    const fakes = deps({ record: runRecord({ status: 'blocked' }) });

    expect(await continueRun({ runId: id }, fakes)).toMatchObject({ ok: true });
  });

  it('takes the number of iterations', async () => {
    const fakes = deps();

    await continueRun({ runId: id, iterations: 3 }, fakes);

    expect(fakes.spawnRun).toHaveBeenCalledWith(
      expect.objectContaining({ argv: expect.arrayContaining(['--iterations', '3']) }),
    );
  });

  it("reuses a stopped run's leftover worktree, uncommitted changes and all", async () => {
    const fakes = deps({ worktrees: [main, leftover], record: runRecord({ status: 'stopped' }) });

    const result = await continueRun({ runId: id }, fakes);

    expect(result).toMatchObject({
      ok: true,
      message: expect.stringContaining(`It picks up the worktree left at ${leftoverPath}`),
    });
  });

  it.each(['queued', 'running'] as const)('refuses a %s run', async (status) => {
    const fakes = deps({ record: runRecord({ status }) });

    expect(await continueRun({ runId: id }, fakes)).toEqual({
      ok: false,
      reason: `${id} is still ${status}. Stop it first: sandwright stop ${id}`,
    });
    expect(fakes.spawnRun).not.toHaveBeenCalled();
  });

  it('refuses a done run, which has nothing left to do', async () => {
    const fakes = deps({ record: runRecord({ status: 'done' }) });

    expect(await continueRun({ runId: id }, fakes)).toEqual({
      ok: false,
      reason: `${id} is done: the agent said the task is complete. To try it again from scratch: sandwright retry ${id}`,
    });
  });

  it('points a done run with a pull request at it, not at a retry', async () => {
    const url = 'https://github.com/me/app/pull/9';
    const fakes = deps({ record: runRecord({ status: 'done', prUrl: url }) });

    expect(await continueRun({ runId: id }, fakes)).toEqual({
      ok: false,
      reason: `${id} is done: the agent said the task is complete. Its pull request: ${url}`,
    });
  });

  it("locks the run's own id, which the new run's record takes over", async () => {
    const fakes = deps();

    await continueRun({ runId: id }, fakes);

    expect(fakes.lockStart).toHaveBeenCalledWith(id);
    expect(fakes.spawnRun).toHaveBeenCalledWith(
      expect.objectContaining({ startLock: `/control/${id}.starting` }),
    );
  });

  it('refuses a second continue while the first is still starting', async () => {
    const fakes = { ...deps(), lockStart: vi.fn(async () => null) };

    expect(await continueRun({ runId: id }, fakes)).toEqual({
      ok: false,
      reason: `${id} is already starting. Look for it in sandwright runs in a moment.`,
    });
    expect(fakes.spawnRun).not.toHaveBeenCalled();
  });

  it('refuses when the branch is gone', async () => {
    const fakes = deps({ branchExists: false });

    expect(await continueRun({ runId: id }, fakes)).toEqual({
      ok: false,
      reason: `Branch ${branch} is gone, so there's nothing to continue. To start over: sandwright retry ${id}`,
    });
  });

  it('refuses when the branch is checked out outside .sandcastle/worktrees/', async () => {
    const fakes = deps({
      worktrees: [`worktree /home/me/app\nHEAD 1\nbranch refs/heads/${branch}`],
    });

    expect(await continueRun({ runId: id }, fakes)).toEqual({
      ok: false,
      reason: `Branch ${branch} is checked out at /home/me/app, and git won't check it out twice. Switch that folder to another branch first.`,
    });
    expect(fakes.spawnRun).not.toHaveBeenCalled();
  });

  it.each(['--force', 'main'])(
    'refuses the branch %s, which sandwright never made',
    async (name) => {
      const fakes = deps({ record: runRecord({ branch: name }) });

      expect(await continueRun({ runId: id }, fakes)).toMatchObject({ ok: false });
      expect(fakes.git).not.toHaveBeenCalled();
    },
  );

  it('refuses a number of iterations below 1', async () => {
    const fakes = deps();

    expect(await continueRun({ runId: id, iterations: 0 }, fakes)).toEqual({
      ok: false,
      reason: 'Iterations must be a whole number of 1 or more, got 0',
    });
  });
});
