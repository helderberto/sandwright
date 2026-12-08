import { access, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { lockHolder, releaseQueueLock, takeQueueLock } from './queue-lock.ts';

describe('queue lock', () => {
  it('lets one runner take it, and names that runner to a second one', async ({ tempDir }) => {
    const path = join(tempDir, 'locks', 'repo.lock');
    const alive = () => true;

    expect(await takeQueueLock({ path, pid: 111, isAlive: alive })).toEqual({ ok: true });
    expect(await takeQueueLock({ path, pid: 222, isAlive: alive })).toEqual({
      ok: false,
      pid: 111,
    });
    expect(await lockHolder({ path, isAlive: alive })).toBe(111);
  });

  it('takes over a lock whose runner is gone', async ({ tempDir }) => {
    const path = join(tempDir, 'repo.lock');
    await takeQueueLock({ path, pid: 111, isAlive: () => true });

    const taken = await takeQueueLock({ path, pid: 222, isAlive: (pid) => pid !== 111 });

    expect(taken).toEqual({ ok: true });
    expect(await lockHolder({ path, isAlive: () => true })).toBe(222);
  });

  it('takes over a lock it cannot read', async ({ tempDir }) => {
    const path = join(tempDir, 'repo.lock');
    await writeFile(path, 'half');

    expect(await takeQueueLock({ path, pid: 222, isAlive: () => true })).toEqual({ ok: true });
  });

  it('has no holder once released', async ({ tempDir }) => {
    const path = join(tempDir, 'repo.lock');
    await takeQueueLock({ path, pid: 111, isAlive: () => true });

    await releaseQueueLock(path);

    await expect(access(path)).rejects.toThrow();
    expect(await lockHolder({ path, isAlive: () => true })).toBeNull();
  });
});
