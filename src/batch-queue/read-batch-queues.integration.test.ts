import { it } from '#/test-support';
import { addBatch, queueLockPath } from './batch-store.ts';
import { takeQueueLock } from './queue-lock.ts';
import { readBatchQueues } from './read-batch-queues.ts';

describe('readBatchQueues', () => {
  it('reads every repo with batches queued, with its runner', async ({ tempDir }) => {
    await addBatch({
      dir: tempDir,
      repo: '/code/app',
      argv: ['run', '--issues', '1'],
      now: new Date('2026-12-08T10:00:00Z'),
    });
    await addBatch({
      dir: tempDir,
      repo: '/code/app',
      argv: ['run', '--pr', '2'],
      now: new Date('2026-12-08T11:00:00Z'),
    });
    await addBatch({
      dir: tempDir,
      repo: '/code/web',
      argv: ['continue', 'hpc5m0'],
      now: new Date('2026-12-08T10:00:00Z'),
    });
    await takeQueueLock({
      path: queueLockPath({ dir: tempDir, repo: '/code/app' }),
      pid: 4242,
      isAlive: () => true,
    });

    const queues = await readBatchQueues({ dir: tempDir, isAlive: (pid) => pid === 4242 });

    expect(queues.toSorted((a, b) => a.repo.localeCompare(b.repo))).toEqual([
      {
        repo: '/code/app',
        runner: 4242,
        batches: [
          expect.objectContaining({ argv: ['run', '--issues', '1'] }),
          expect.objectContaining({ argv: ['run', '--pr', '2'] }),
        ],
      },
      {
        repo: '/code/web',
        runner: null,
        batches: [expect.objectContaining({ argv: ['continue', 'hpc5m0'] })],
      },
    ]);
  });

  it('reads none when the folder is missing', async ({ tempDir }) => {
    expect(await readBatchQueues({ dir: `${tempDir}/none`, isAlive: () => true })).toEqual([]);
  });
});
