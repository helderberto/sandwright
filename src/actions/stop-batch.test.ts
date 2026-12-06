import { runRecord } from '#/test-support';
import { stopBatch } from './stop-batch.ts';
import type { ProcessInfo } from './types.ts';

const batch = '20261205-0930';
const live = [
  runRecord({ id: 'a', status: 'running' }),
  runRecord({ id: 'b', status: 'queued' }),
  runRecord({ id: 'c', status: 'done' }),
];

// The batch's own process: sandwright run, started just before it queued its runs at 09:30.
const batchProcess: ProcessInfo = {
  kind: 'found',
  command: 'node /usr/local/bin/sandwright run',
  startedAt: new Date('2026-12-05T09:29:58.000Z'),
};

const deps = (records = live, info: ProcessInfo = batchProcess) => ({
  readRecords: vi.fn(async () => records),
  inspectProcess: vi.fn(async () => info),
  requestStop: vi.fn<(id: string) => Promise<void>>(async () => {}),
});

describe('stopBatch', () => {
  it('asks each live run of the batch to stop through a control request', async () => {
    const fakes = deps();

    const result = await stopBatch({ batchId: batch }, fakes);

    expect(fakes.inspectProcess).toHaveBeenCalledWith(4242);
    expect(fakes.requestStop.mock.calls).toEqual([['a'], ['b']]);
    expect(result).toEqual({
      ok: true,
      message: `Asked batch ${batch}'s 2 live runs to stop. They end as stopped within a few seconds, and keep their branches.`,
    });
  });

  it('refuses a batch with no live run, signalling nothing', async () => {
    const fakes = deps([runRecord({ status: 'interrupted' }), runRecord({ status: 'done' })]);

    expect(await stopBatch({ batchId: batch }, fakes)).toEqual({
      ok: false,
      reason: `No live run in batch ${batch}. Nothing to stop.`,
    });
    expect(fakes.requestStop).not.toHaveBeenCalled();
  });

  it('ignores live runs of other batches', async () => {
    const fakes = deps([runRecord({ batchId: 'other', status: 'running' })]);

    expect(await stopBatch({ batchId: batch }, fakes)).toMatchObject({ ok: false });
    expect(fakes.requestStop).not.toHaveBeenCalled();
  });

  it("refuses when the record's pid now belongs to another program", async () => {
    const fakes = deps(live, { ...batchProcess, command: 'vim notes.txt' });

    expect(await stopBatch({ batchId: batch }, fakes)).toEqual({
      ok: false,
      reason: `Process 4242 isn't a sandwright run any more. Nothing was signalled.`,
    });
    expect(fakes.requestStop).not.toHaveBeenCalled();
  });

  it('refuses a sandwright run that started after the batch was queued: the pid was reused', async () => {
    const fakes = deps(live, { ...batchProcess, startedAt: new Date('2026-12-05T09:31:01.000Z') });

    expect(await stopBatch({ batchId: batch }, fakes)).toEqual({
      ok: false,
      reason: `Process 4242 started after batch ${batch} was queued, so it's another run now. Nothing was signalled.`,
    });
    expect(fakes.requestStop).not.toHaveBeenCalled();
  });

  it('allows for a start time read to the second, up to a minute after queueing', async () => {
    const fakes = deps(live, { ...batchProcess, startedAt: new Date('2026-12-05T09:30:59.000Z') });

    expect(await stopBatch({ batchId: batch }, fakes)).toMatchObject({ ok: true });
  });

  it.each([
    ['ps is missing or failed', { kind: 'unverifiable' } as const],
    ['its start time is unreadable', { ...batchProcess, startedAt: null }],
  ])("says it couldn't verify the process when %s", async (_, info) => {
    const fakes = deps(live, info);

    expect(await stopBatch({ batchId: batch }, fakes)).toEqual({
      ok: false,
      reason: `Couldn't verify that process 4242 is batch ${batch}'s sandwright run. Nothing was signalled.`,
    });
    expect(fakes.requestStop).not.toHaveBeenCalled();
  });

  it('says so when the process has exited', async () => {
    const fakes = deps(live, { kind: 'gone' });

    expect(await stopBatch({ batchId: batch }, fakes)).toEqual({
      ok: false,
      reason: `Process 4242 has exited. Nothing was signalled.`,
    });
  });

  it('refuses an id that is not a batch id', async () => {
    const fakes = deps();

    expect(await stopBatch({ batchId: '1; rm -rf' }, fakes)).toMatchObject({ ok: false });
    expect(fakes.readRecords).not.toHaveBeenCalled();
  });
});
