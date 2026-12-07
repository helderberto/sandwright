import { runRecord } from '#/test-support';
import { stopRun } from './stop-run.ts';

const deps = (record = runRecord({ status: 'running' })) => ({
  readRecord: vi.fn(async () => record),
  requestStop: vi.fn(async () => {}),
});

describe('stopRun', () => {
  it('asks the sandwright run process to stop a running job, keeping its branch', async () => {
    const fakes = deps();

    const result = await stopRun({ runId: runRecord().id }, fakes);

    expect(fakes.requestStop).toHaveBeenCalledWith(runRecord().id);
    expect(result).toEqual({
      ok: true,
      message: `Asked ${runRecord().id} to stop. It ends as stopped within a few seconds, and keeps its branch sandwright/fix-login-20261205-0930.`,
    });
  });

  it('asks a paused job to stop', async () => {
    const fakes = deps(runRecord({ status: 'paused' }));

    const result = await stopRun({ runId: runRecord().id }, fakes);

    expect(fakes.requestStop).toHaveBeenCalledWith(runRecord().id);
    expect(result).toMatchObject({ ok: true });
  });

  it('asks a queued job to be skipped when its turn comes', async () => {
    const fakes = deps(runRecord({ status: 'queued' }));

    const result = await stopRun({ runId: runRecord().id }, fakes);

    expect(fakes.requestStop).toHaveBeenCalled();
    expect(result).toMatchObject({ ok: true, message: expect.stringContaining('skipped') });
  });

  it('refuses a run whose process is gone', async () => {
    const fakes = deps(runRecord({ status: 'interrupted' }));

    expect(await stopRun({ runId: runRecord().id }, fakes)).toEqual({
      ok: false,
      reason: `${runRecord().id} isn't running: its sandwright run process is gone. Nothing to stop.`,
    });
    expect(fakes.requestStop).not.toHaveBeenCalled();
  });

  it.each(['done', 'incomplete', 'failed', 'stopped'] as const)(
    'refuses a run that already ended %s',
    async (status) => {
      const fakes = deps(runRecord({ status }));

      expect(await stopRun({ runId: runRecord().id }, fakes)).toEqual({
        ok: false,
        reason: `${runRecord().id} already ended: ${status}. Nothing to stop.`,
      });
      expect(fakes.requestStop).not.toHaveBeenCalled();
    },
  );

  it('refuses an invalid or unknown id', async () => {
    expect(await stopRun({ runId: 'a/b' }, deps())).toMatchObject({ ok: false });
    expect(
      await stopRun({ runId: 'missing' }, { ...deps(), readRecord: async () => null }),
    ).toMatchObject({
      ok: false,
      reason: expect.stringContaining('No run missing'),
    });
  });
});
