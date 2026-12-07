import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { newBatch } from './batch-file.ts';
import { readBatch, readBatches, updateBatchSync, writeBatchSync } from './batch-store.ts';

const batch = newBatch({
  id: '20261205-0930',
  pid: 4242,
  cwd: '/home/me/app',
  argv: ['run'],
  options: { parallel: 2, merge: true, budgetMs: null, watch: false },
  runIds: ['sandwright-a'],
  resume: null,
  now: '2026-12-05T09:30:00.000Z',
});

describe('batch store', () => {
  it('writes a batch and reads it back, creating the folder', async ({ tempDir }) => {
    const dir = join(tempDir, 'batches');

    writeBatchSync({ dir, batch });

    expect(await readBatch({ dir, id: batch.id })).toEqual(batch);
    expect(await readBatches(dir)).toEqual([batch]);
  });

  it('lands the file under its name in one rename, leaving no temp file', async ({ tempDir }) => {
    writeBatchSync({ dir: tempDir, batch });
    writeBatchSync({ dir: tempDir, batch: { ...batch, stopped: true } });

    expect(await readdir(tempDir)).toEqual([`${batch.id}.json`]);
  });

  it('keeps the last whole batch when a write died halfway', async ({ tempDir }) => {
    writeBatchSync({ dir: tempDir, batch });
    await writeFile(join(tempDir, `${batch.id}.json.4242.tmp`), '{"id": "2026');

    expect(await readBatches(tempDir)).toEqual([batch]);
  });

  it('reads a cut-short or foreign file as no batch', async ({ tempDir }) => {
    await writeFile(join(tempDir, 'broken.json'), '{"id": "brok');

    expect(await readBatches(tempDir)).toEqual([]);
    expect(await readBatch({ dir: tempDir, id: 'broken' })).toBeNull();
  });

  it('reads none from a folder that does not exist yet', async ({ tempDir }) => {
    expect(await readBatches(join(tempDir, 'missing'))).toEqual([]);
  });

  it('updates a batch from what is on disk', async ({ tempDir }) => {
    writeBatchSync({ dir: tempDir, batch });

    updateBatchSync({ dir: tempDir, id: batch.id, change: (b) => ({ ...b, stopped: true }) });

    const saved = JSON.parse(await readFile(join(tempDir, `${batch.id}.json`), 'utf8'));
    expect(saved).toMatchObject({ stopped: true, tasks: batch.tasks });
  });

  it('refuses an unsafe id', async ({ tempDir }) => {
    expect(await readBatch({ dir: tempDir, id: '../etc' })).toBeNull();
  });
});
