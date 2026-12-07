import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it, runRecord } from '#/test-support';
import { newBatch } from './batch-file.ts';
import { readBatch } from './batch-store.ts';
import { trackBatch } from './track-batch.ts';

const batch = newBatch({
  id: '20261205-0930',
  pid: 4242,
  cwd: '/home/me/app',
  argv: ['run'],
  options: { parallel: 2, merge: true, budgetMs: null, watch: false },
  runIds: ['sandwright-a', 'sandwright-b'],
  resume: null,
  now: '2026-12-05T09:30:00.000Z',
});
const now = () => '2026-12-05T10:00:00.000Z';

describe('trackBatch', () => {
  it('saves the batch, then each record change behind the record itself', async ({ tempDir }) => {
    const saved = vi.fn(async () => {});
    const tracker = trackBatch({ dir: tempDir, batch, warn: vi.fn(), now });

    await tracker.save(saved)(runRecord({ id: 'sandwright-a', status: 'running' }));
    await tracker.save(saved)(runRecord({ id: 'sandwright-b', status: 'done' }));

    expect(saved).toHaveBeenCalledTimes(2);
    expect(await readBatch({ dir: tempDir, id: batch.id })).toMatchObject({
      updatedAt: '2026-12-05T10:00:00.000Z',
      tasks: [
        { runId: 'sandwright-a', status: 'running' },
        { runId: 'sandwright-b', status: 'done' },
      ],
    });
  });

  it('marks runs landed, the batch stopped, and the batch ended', async ({ tempDir }) => {
    const tracker = trackBatch({ dir: tempDir, batch, warn: vi.fn(), now });
    await tracker.save(async () => {})(runRecord({ id: 'sandwright-a', status: 'done' }));

    tracker.landed(['sandwright-a']);
    tracker.stop();
    tracker.end();

    expect(await readBatch({ dir: tempDir, id: batch.id })).toMatchObject({
      tasks: [{ status: 'landed' }, { status: 'queued' }],
      stopped: true,
      endedAt: '2026-12-05T10:00:00.000Z',
    });
  });

  it('records when a watch checks next', async ({ tempDir }) => {
    const tracker = trackBatch({ dir: tempDir, batch, warn: vi.fn(), now });

    tracker.nextCheck('2026-12-05T10:05:00.000Z');

    expect(await readBatch({ dir: tempDir, id: batch.id })).toMatchObject({
      nextCheckAt: '2026-12-05T10:05:00.000Z',
    });
  });

  it('warns, never throws, when the batch file cannot be written', async ({ tempDir }) => {
    const warn = vi.fn();
    const notAFolder = join(tempDir, 'file');
    await writeFile(notAFolder, '');
    const tracker = trackBatch({ dir: notAFolder, batch, warn, now });

    tracker.end();
    await tracker.save(async () => {})(runRecord({ id: 'sandwright-a' }));

    expect(warn).toHaveBeenCalledWith(expect.stringContaining("couldn't save batch"));
  });
});
