import { runRecord, it } from '#/test-support';
import { readRunRecord, writeRunRecord } from './run-store.ts';
import { batchRunIdsSync, stopRecordsSync } from './stop-records-sync.ts';

const now = '2026-12-05T09:45:00.000Z';
const alive = () => true;

describe('stopRecordsSync', () => {
  beforeEach(() => {
    vi.setSystemTime(new Date('2026-12-05T10:00:00.000Z'));
  });

  it('ends running and queued records as stopped, before an exit in the same tick', async ({
    tempDir,
  }) => {
    const running = runRecord({ id: 'a', status: 'running', finishedAt: null, commits: null });
    const queued = runRecord({ id: 'b', status: 'queued', startedAt: null, finishedAt: null });
    await Promise.all([running, queued].map((record) => writeRunRecord({ dir: tempDir, record })));

    stopRecordsSync({ dir: tempDir, ids: ['a', 'b'], reason: 'Stopped with Ctrl-C', now });

    expect(await readRunRecord({ dir: tempDir, id: 'a', isAlive: alive })).toEqual({
      ...running,
      status: 'stopped',
      finishedAt: now,
      updatedAt: now,
      error: 'Stopped with Ctrl-C',
    });
    expect(await readRunRecord({ dir: tempDir, id: 'b', isAlive: alive })).toMatchObject({
      status: 'stopped',
      startedAt: null,
      finishedAt: now,
    });
  });

  it('leaves finished records alone, and skips missing ones', async ({ tempDir }) => {
    const done = runRecord({ id: 'a', status: 'done' });
    await writeRunRecord({ dir: tempDir, record: done });

    stopRecordsSync({ dir: tempDir, ids: ['a', 'missing'], reason: 'Stopped with Ctrl-C', now });

    expect(await readRunRecord({ dir: tempDir, id: 'a', isAlive: alive })).toEqual(done);
    expect(await readRunRecord({ dir: tempDir, id: 'missing', isAlive: alive })).toBeNull();
  });
});

describe('batchRunIdsSync', () => {
  it("lists the ids of one batch's records, and nothing for a missing folder", async ({
    tempDir,
  }) => {
    const records = [
      runRecord({ id: 'a', batchId: 'watch' }),
      runRecord({ id: 'b', batchId: 'other' }),
      runRecord({ id: 'c', batchId: 'watch' }),
    ];
    await Promise.all(records.map((record) => writeRunRecord({ dir: tempDir, record })));

    expect(batchRunIdsSync({ dir: tempDir, batchId: 'watch' }).toSorted()).toEqual(['a', 'c']);
    expect(batchRunIdsSync({ dir: `${tempDir}/missing`, batchId: 'watch' })).toEqual([]);
  });
});
