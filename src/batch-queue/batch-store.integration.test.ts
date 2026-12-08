import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { addBatch, listBatches, removeBatch, repoQueueDir } from './batch-store.ts';

const REPO = '/code/app';

describe('batch store', () => {
  it('lists batches in the order they were added', async ({ tempDir }) => {
    await addBatch({
      dir: tempDir,
      repo: REPO,
      argv: ['run', '--issues', '160'],
      now: new Date('2026-12-08T10:00:00Z'),
    });
    await addBatch({
      dir: tempDir,
      repo: REPO,
      argv: ['continue', 'abc123'],
      now: new Date('2026-12-08T09:00:00Z'),
    });
    await addBatch({
      dir: tempDir,
      repo: REPO,
      argv: ['run', '--pr', '7'],
      now: new Date('2026-12-08T11:00:00Z'),
    });

    const batches = await listBatches({ dir: tempDir, repo: REPO });

    expect(batches.map(({ argv }) => argv.join(' '))).toEqual([
      'continue abc123',
      'run --issues 160',
      'run --pr 7',
    ]);
  });

  it('keeps each repo to its own queue', async ({ tempDir }) => {
    await addBatch({ dir: tempDir, repo: REPO, argv: ['run', '--issues', '1'], now: new Date() });

    expect(await listBatches({ dir: tempDir, repo: '/code/other' })).toEqual([]);
  });

  it('removes a batch by id, and says whether it was there', async ({ tempDir }) => {
    const added = await addBatch({
      dir: tempDir,
      repo: REPO,
      argv: ['run', '--issues', '1'],
      now: new Date(),
    });

    expect(await removeBatch({ dir: tempDir, repo: REPO, id: added.id })).toBe(true);
    expect(await removeBatch({ dir: tempDir, repo: REPO, id: added.id })).toBe(false);
    expect(await listBatches({ dir: tempDir, repo: REPO })).toEqual([]);
  });

  it('skips a file that is not a batch', async ({ tempDir }) => {
    await addBatch({ dir: tempDir, repo: REPO, argv: ['run', '--issues', '1'], now: new Date() });
    await writeFile(join(repoQueueDir({ dir: tempDir, repo: REPO }), '0-bad.json'), '{"id":3}');

    expect(await listBatches({ dir: tempDir, repo: REPO })).toHaveLength(1);
  });
});
