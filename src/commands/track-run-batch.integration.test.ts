import { readdir } from 'node:fs/promises';
import { readBatches } from '#/batches';
import { it } from '#/test-support';
import { trackRunBatch } from './track-run-batch.ts';

describe('trackRunBatch', () => {
  it('writes the batch file, so sandwright resume can find the batch', async ({ tempDir }) => {
    trackRunBatch({
      dir: tempDir,
      batch: {
        id: '20261205-0930',
        argv: ['--issues'],
        plan: { parallel: 2, merge: true, budgetMs: null },
        watch: false,
        runIds: ['a'],
        resume: null,
        now: '2026-12-05T09:30:00.000Z',
      },
    });

    expect(await readdir(tempDir)).toHaveLength(1);
  });

  it('saves the whole command, so resume can run it again', async ({ tempDir }) => {
    trackRunBatch({
      dir: tempDir,
      batch: {
        id: '20261205-0930',
        argv: ['--issues', '--watch', '--repo', '/home/me/app'],
        plan: { parallel: 2, merge: true, budgetMs: null },
        watch: true,
        runIds: [],
        resume: null,
        now: '2026-12-05T09:30:00.000Z',
      },
    });

    const [batch] = await readBatches(tempDir);

    expect(batch?.argv).toEqual(['run', '--issues', '--watch', '--repo', '/home/me/app']);
  });
});
