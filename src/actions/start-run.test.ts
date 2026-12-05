import { runRecord } from '#/test-support';
import { startRun } from './start-run.ts';

const deps = (briefExists = true) => ({
  logsDir: '/home/me/.local/state/sandwright/logs',
  spawnRun: vi.fn(async () => 5150),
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
    });
    expect(started).toEqual({
      ok: true,
      pid: 5150,
      logPath:
        '/home/me/.local/state/sandwright/logs/retry-20261205-110203-sandwright-fix-login-20261205-0930.log',
    });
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
