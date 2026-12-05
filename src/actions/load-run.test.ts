import { runRecord } from '#/test-support';
import { loadRun } from './load-run.ts';

describe('loadRun', () => {
  it('reads the record fresh by its id', async () => {
    const readRecord = vi.fn(async () => runRecord());

    await expect(loadRun({ runId: runRecord().id, readRecord })).resolves.toEqual({
      ok: true,
      record: runRecord(),
    });
    expect(readRecord).toHaveBeenCalledWith(runRecord().id);
  });

  it('refuses an id that is not a run id, without reading', async () => {
    const readRecord = vi.fn(async () => runRecord());

    await expect(loadRun({ runId: '../etc/passwd', readRecord })).resolves.toEqual({
      ok: false,
      reason: 'Invalid run id "../etc/passwd": use the id sandwright runs lists',
    });
    expect(readRecord).not.toHaveBeenCalled();
  });

  it('refuses a run it has no record of', async () => {
    await expect(loadRun({ runId: 'gone', readRecord: async () => null })).resolves.toEqual({
      ok: false,
      reason: 'No run gone. sandwright runs lists the last seven days of runs',
    });
  });
});
