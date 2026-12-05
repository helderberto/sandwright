import { runRecord } from '#/test-support';
import { stopBatch } from './stop-batch.ts';

const batch = '20261205-0930';
const live = [
  runRecord({ id: 'a', status: 'running' }),
  runRecord({ id: 'b', status: 'queued' }),
  runRecord({ id: 'c', status: 'done' }),
];

const deps = (records = live, isSandwright = true) => ({
  readRecords: vi.fn(async () => records),
  isSandwrightProcess: vi.fn(async () => isSandwright),
  interrupt: vi.fn(),
});

describe('stopBatch', () => {
  it("sends the batch's sandwright run process Ctrl-C, as if pressed in its terminal", async () => {
    const fakes = deps();

    const result = await stopBatch({ batchId: batch }, fakes);

    expect(fakes.isSandwrightProcess).toHaveBeenCalledWith(4242);
    expect(fakes.interrupt).toHaveBeenCalledWith(4242);
    expect(fakes.interrupt).toHaveBeenCalledTimes(1);
    expect(result).toEqual({
      ok: true,
      message: `Sent Ctrl-C to batch ${batch} (pid 4242): its 2 live runs stop, and keep their branches.`,
    });
  });

  it('refuses a batch with no live run, signalling nothing', async () => {
    const fakes = deps([runRecord({ status: 'interrupted' }), runRecord({ status: 'done' })]);

    expect(await stopBatch({ batchId: batch }, fakes)).toEqual({
      ok: false,
      reason: `No live run in batch ${batch}. Nothing to stop.`,
    });
    expect(fakes.interrupt).not.toHaveBeenCalled();
  });

  it('ignores live runs of other batches', async () => {
    const fakes = deps([runRecord({ batchId: 'other', status: 'running' })]);

    expect(await stopBatch({ batchId: batch }, fakes)).toMatchObject({ ok: false });
    expect(fakes.interrupt).not.toHaveBeenCalled();
  });

  it("refuses when the record's pid now belongs to another program", async () => {
    const fakes = deps(live, false);

    expect(await stopBatch({ batchId: batch }, fakes)).toEqual({
      ok: false,
      reason: `Process 4242 isn't a sandwright run any more. Nothing was signalled.`,
    });
    expect(fakes.interrupt).not.toHaveBeenCalled();
  });

  it('refuses an id that is not a batch id', async () => {
    const fakes = deps();

    expect(await stopBatch({ batchId: '1; rm -rf' }, fakes)).toMatchObject({ ok: false });
    expect(fakes.readRecords).not.toHaveBeenCalled();
  });
});
