import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { takeQueueLock } from './queue-lock.ts';
import type { LockResult } from './types.ts';

vi.mock('node:fs/promises', async (importOriginal) => {
  const actual = await importOriginal<typeof import('node:fs/promises')>();
  return { ...actual, rm: vi.fn(actual.rm) };
});

describe('queue lock takeover race', () => {
  it('gives a stale lock to one runner when another takes it over meanwhile', async ({
    tempDir,
  }) => {
    const path = join(tempDir, 'repo.lock');
    const isAlive = (pid: number) => pid !== 1;
    await takeQueueLock({ path, pid: 1, isAlive: () => true });
    const actualRm = vi.mocked(rm).getMockImplementation() ?? rm;
    const first = Promise.withResolvers<LockResult>();
    vi.mocked(rm).mockImplementationOnce(async (...args) => {
      first.resolve(await takeQueueLock({ path, pid: 200, isAlive }));
      return actualRm(...args);
    });

    const second = await takeQueueLock({ path, pid: 300, isAlive });

    expect([await first.promise, second].filter((result) => result.ok)).toHaveLength(1);
  });
});
