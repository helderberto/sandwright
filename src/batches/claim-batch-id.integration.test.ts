import { join } from 'node:path';
import { it } from '#/test-support';
import { newBatch } from './batch-file.ts';
import { readBatches, writeBatchSync } from './batch-store.ts';
import { claimBatchId } from './claim-batch-id.ts';

const date = new Date('2026-12-10T16:56:12.000Z');

const batchOf = (id: string) =>
  newBatch({
    id,
    pid: 1,
    cwd: '/w/app',
    argv: ['watch'],
    options: { parallel: 1, merge: false, budgetMs: null, watch: true },
    runIds: [],
    resume: null,
    now: date.toISOString(),
  });

describe('claimBatchId', () => {
  it('names a batch by its minute', async ({ tempDir }) => {
    expect(await claimBatchId({ dir: tempDir, date })).toBe('20261210-1656');
  });

  it('gives two batches started in the same minute their own ids and files', async ({
    tempDir,
  }) => {
    const dir = join(tempDir, 'batches');
    const first = await claimBatchId({ dir, date });
    const second = await claimBatchId({ dir, date });
    writeBatchSync({ dir, batch: batchOf(first) });
    writeBatchSync({ dir, batch: batchOf(second) });

    expect(second).toBe('20261210-1656-2');
    expect((await readBatches(dir)).map(({ id }) => id)).toEqual([second, first]);
  });

  it('claims concurrently without sharing an id', async ({ tempDir }) => {
    const ids = await Promise.all([1, 2, 3].map(() => claimBatchId({ dir: tempDir, date })));

    expect(new Set(ids).size).toBe(3);
  });
});
