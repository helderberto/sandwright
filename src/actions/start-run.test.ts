import { runRecord } from '#/test-support';
import { startRun } from './start-run.ts';

const lock = '/home/me/.local/state/sandwright/control/sandwright-fix-login-20261205-0930.starting';

const deps = (briefExists = true) => ({
  logsDir: '/home/me/.local/state/sandwright/logs',
  spawnRun: vi.fn(async () => 5150),
  lockStart: vi.fn(async (): Promise<string | null> => lock),
  unlockStart: vi.fn(async () => {}),
  fileExists: vi.fn((path: string) => briefExists || path === '/home/me/app'),
  now: () => new Date('2026-12-05T11:02:03.000Z'),
});

describe('startRun', () => {
  it('spawns sandwright run in the repo, its output in a log of its own', async () => {
    const fakes = deps();

    const started = await startRun({
      record: runRecord(),
      argv: ['run', 'x'],
      kind: 'retry',
      deps: fakes,
    });

    expect(fakes.spawnRun).toHaveBeenCalledWith({
      repo: '/home/me/app',
      argv: ['run', 'x'],
      logPath:
        '/home/me/.local/state/sandwright/logs/retry-20261205-110203-sandwright-fix-login-20261205-0930.log',
      startLock: lock,
      lineage: { kind: 'retry', runId: 'sandwright-fix-login-20261205-0930' },
    });
    expect(fakes.lockStart).toHaveBeenCalledWith(runRecord().id);
    expect(started).toEqual({
      ok: true,
      pid: 5150,
      logPath:
        '/home/me/.local/state/sandwright/logs/retry-20261205-110203-sandwright-fix-login-20261205-0930.log',
    });
  });

  it('locks the id the new run gets, when it differs from the record', async () => {
    const fakes = deps();

    await startRun({
      record: runRecord(),
      argv: [],
      kind: 'retry',
      lockId: 'sandwright-fix-login-20261205-1102',
      deps: fakes,
    });

    expect(fakes.lockStart).toHaveBeenCalledWith('sandwright-fix-login-20261205-1102');
  });

  it('refuses while another start of the same run holds the lock', async () => {
    const fakes = { ...deps(), lockStart: vi.fn(async () => null) };

    expect(await startRun({ record: runRecord(), argv: [], kind: 'retry', deps: fakes })).toEqual({
      ok: false,
      reason: `${runRecord().id} is already starting. Look for it in sandwright runs in a moment.`,
    });
    expect(fakes.spawnRun).not.toHaveBeenCalled();
  });

  it('lets the lock go when the run fails to spawn', async () => {
    const fakes = {
      ...deps(),
      spawnRun: vi.fn(async (): Promise<number> => {
        throw new Error('spawn node ENOENT');
      }),
    };

    await expect(
      startRun({ record: runRecord(), argv: [], kind: 'retry', deps: fakes }),
    ).rejects.toThrow('spawn node ENOENT');
    expect(fakes.unlockStart).toHaveBeenCalledWith(lock);
  });

  it('refuses a brief run whose brief is gone', async () => {
    const fakes = deps(false);

    expect(await startRun({ record: runRecord(), argv: [], kind: 'retry', deps: fakes })).toEqual({
      ok: false,
      reason:
        "The brief /home/me/app/.sandwright/briefs/fix-login.md is gone, so its task can't run again.",
    });
    expect(fakes.spawnRun).not.toHaveBeenCalled();
  });

  it('refuses a repo that is gone', async () => {
    const fakes = { ...deps(), fileExists: (path: string) => path !== '/home/me/app' };

    expect(
      await startRun({ record: runRecord(), argv: [], kind: 'retry', deps: fakes }),
    ).toMatchObject({
      ok: false,
      reason: 'The repo /home/me/app is gone.',
    });
  });

  it('needs no brief file for an issue run', async () => {
    const fakes = { ...deps(), fileExists: (path: string) => path === '/home/me/app' };
    const record = runRecord({ brief: '', issue: { number: 42, title: 'Sort' } });

    expect(await startRun({ record, argv: [], kind: 'continue', deps: fakes })).toMatchObject({
      ok: true,
    });
  });
});
