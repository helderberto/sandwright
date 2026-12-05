import { runRecord } from '#/test-support';
import { retryRun } from './retry-run.ts';

const deps = (record = runRecord({ status: 'failed' })) => ({
  readRecord: vi.fn(async () => record),
  logsDir: '/home/me/.local/state/sandwright/logs',
  spawnRun: vi.fn(async () => 5150),
  fileExists: () => true,
  now: () => new Date('2026-12-05T11:02:03.000Z'),
});

const logPath =
  '/home/me/.local/state/sandwright/logs/retry-20261205-110203-sandwright-fix-login-20261205-0930.log';

describe('retryRun', () => {
  it('starts a new sandwright run for the same brief, on a fresh branch', async () => {
    const fakes = deps();

    const result = await retryRun({ runId: runRecord().id }, fakes);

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
      ],
      logPath,
    });
    expect(result).toEqual({
      ok: true,
      pid: 5150,
      logPath,
      message: `Retrying ${runRecord().id} on a fresh branch: sandwright run started as pid 5150. Its output: ${logPath}`,
    });
  });

  it('retries an issue by its number', async () => {
    const fakes = deps(
      runRecord({ status: 'done', brief: '', issue: { number: 42, title: 'Sort' } }),
    );

    await retryRun({ runId: runRecord().id }, fakes);

    expect(fakes.spawnRun).toHaveBeenCalledWith(
      expect.objectContaining({ argv: expect.arrayContaining(['--issues', '42']) }),
    );
  });

  it.each(['queued', 'running'] as const)('refuses a %s run', async (status) => {
    const fakes = deps(runRecord({ status }));

    expect(await retryRun({ runId: runRecord().id }, fakes)).toEqual({
      ok: false,
      reason: `${runRecord().id} is still ${status}. Stop it first: sandwright stop ${runRecord().id}`,
    });
    expect(fakes.spawnRun).not.toHaveBeenCalled();
  });

  it('refuses a run with a pull request, so the issue never gets a second one', async () => {
    const url = 'https://github.com/me/app/pull/9';
    const fakes = deps(
      runRecord({ status: 'done', brief: '', issue: { number: 42, title: 'Sort' }, prUrl: url }),
    );

    expect(await retryRun({ runId: runRecord().id }, fakes)).toEqual({
      ok: false,
      reason: `${runRecord().id} already has a pull request: ${url}. A retry would open another. To start over, close it, then: sandwright run --issues 42`,
    });
    expect(fakes.spawnRun).not.toHaveBeenCalled();
  });

  it('refuses in the minute the run started, whose stamp a new branch would reuse', async () => {
    const fakes = { ...deps(), now: () => new Date('2026-12-05T09:30:40.000Z') };

    expect(await retryRun({ runId: runRecord().id }, fakes)).toEqual({
      ok: false,
      reason: `${runRecord().id} started this minute, and a retry now would get its branch name. Try again in a minute.`,
    });
  });

  it('refuses an unknown run', async () => {
    expect(
      await retryRun({ runId: 'missing' }, { ...deps(), readRecord: async () => null }),
    ).toMatchObject({
      ok: false,
    });
  });
});
