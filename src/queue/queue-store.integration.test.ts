import { readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { queueSaver, readQueues, writeQueue } from './queue-store.ts';
import type { IssueQueue } from './types.ts';

const queue = (repo: string): IssueQueue => ({
  repo,
  checkedAt: '2026-12-07T10:00:00.000Z',
  ready: [{ number: 7, title: 'Sort', url: 'https://x/7', priority: 'high', blockers: [] }],
  blocked: [{ number: 9, title: 'Page', url: 'https://x/9', priority: 'normal', blockers: [7] }],
});

describe('queue store', () => {
  it('keeps one queue per repo, the last one written', async ({ tempDir }) => {
    const dir = join(tempDir, 'queues');

    await writeQueue({ dir, queue: queue('/code/app') });
    await writeQueue({ dir, queue: { ...queue('/code/app'), ready: [] } });
    await writeQueue({ dir, queue: queue('/code/api') });

    const queues = await readQueues(dir);
    expect(queues.map(({ repo }) => repo).toSorted()).toEqual(['/code/api', '/code/app']);
    expect(queues.find(({ repo }) => repo === '/code/app')?.ready).toEqual([]);
    expect(await readdir(dir)).toHaveLength(2);
  });

  it('saves a poll for the repo it watches', async ({ tempDir }) => {
    const issue = { number: 3, title: 'T', body: 'B', url: 'u', parent: null, areas: [] };

    queueSaver({ dir: tempDir, repo: '/code/app' })({
      ready: [{ ...issue, priority: 'low', blockers: [] }],
      blocked: [],
    });

    await vi.waitFor(async () => {
      expect(await readQueues(tempDir)).toEqual([
        expect.objectContaining({
          repo: '/code/app',
          ready: [{ number: 3, title: 'T', url: 'u', priority: 'low', blockers: [] }],
        }),
      ]);
    });
  });

  it('saves the next chore with the poll', async ({ tempDir }) => {
    const chore = { brief: 'chores/deps.md', at: '2026-12-08T00:00:00.000Z' };

    queueSaver({ dir: tempDir, repo: '/code/app', chore: async () => chore })({
      ready: [],
      blocked: [],
    });

    await vi.waitFor(async () => {
      expect((await readQueues(tempDir))[0]?.chore).toEqual(chore);
    });
  });

  it('saves the poll without a chore when reading it fails', async ({ tempDir }) => {
    queueSaver({
      dir: tempDir,
      repo: '/code/app',
      chore: async () => {
        throw new Error('gh down');
      },
    })({ ready: [], blocked: [] });

    await vi.waitFor(async () => {
      expect(await readQueues(tempDir)).toEqual([expect.objectContaining({ repo: '/code/app' })]);
    });
  });

  it('skips files it cannot read, and reads nothing from a missing folder', async ({ tempDir }) => {
    await writeFile(join(tempDir, 'broken.json'), '{');

    expect(await readQueues(tempDir)).toEqual([]);
    expect(await readQueues(join(tempDir, 'missing'))).toEqual([]);
  });
});
