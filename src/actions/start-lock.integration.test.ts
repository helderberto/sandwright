import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import {
  holdStartLock,
  readStartLock,
  recordStartPid,
  releaseStartLock,
  takeStartLock,
} from './start-lock.ts';

const now = new Date('2026-12-05T11:02:03.000Z');
const later = (ms: number) => new Date(now.getTime() + ms);

describe('takeStartLock', () => {
  it('takes a free lock, saying when it was asked for', async ({ tempDir }) => {
    const path = join(tempDir, 'control', 'a.starting');

    expect(await takeStartLock({ path, now })).toBe(true);
    expect(JSON.parse(await readFile(path, 'utf8'))).toEqual({
      pid: process.pid,
      requestedAt: now.toISOString(),
    });
  });

  it('refuses a lock another start holds', async ({ tempDir }) => {
    const path = join(tempDir, 'a.starting');
    await takeStartLock({ path, now });

    expect(await takeStartLock({ path, now: later(60_000) })).toBe(false);
  });

  it('only one of two starts at once gets the lock', async ({ tempDir }) => {
    const path = join(tempDir, 'a.starting');

    const taken = await Promise.all([takeStartLock({ path, now }), takeStartLock({ path, now })]);

    expect(taken.filter(Boolean)).toHaveLength(1);
  });

  it('replaces a lock left over from a start that never finished', async ({ tempDir }) => {
    const path = join(tempDir, 'a.starting');
    await takeStartLock({ path, now });

    expect(await takeStartLock({ path, now: later(3 * 60_000) })).toBe(true);
    expect(JSON.parse(await readFile(path, 'utf8'))).toMatchObject({
      requestedAt: later(3 * 60_000).toISOString(),
    });
  });

  it('holds a lock it cannot read until it is old enough', async ({ tempDir }) => {
    const path = join(tempDir, 'a.starting');
    await writeFile(path, '{"pi');

    expect(await takeStartLock({ path, now: new Date() })).toBe(false);
  });
});

describe('takeStartLock with a child pid', () => {
  const deadPid = 2 ** 22 + 12345;

  it('replaces a lock whose child is dead, however young', async ({ tempDir }) => {
    const path = join(tempDir, 'a.starting');
    await takeStartLock({ path, now });
    await recordStartPid({ path, pid: deadPid });

    expect(await takeStartLock({ path, now })).toBe(true);
  });

  it('keeps a lock whose child is alive, however old', async ({ tempDir }) => {
    const path = join(tempDir, 'a.starting');
    await takeStartLock({ path, now });
    await recordStartPid({ path, pid: process.pid });

    expect(await takeStartLock({ path, now: later(10 * 60_000) })).toBe(false);
  });

  it('replaces a lock marked failed, even with a live child', async ({ tempDir }) => {
    const path = join(tempDir, 'a.starting');
    await takeStartLock({ path, now });
    await recordStartPid({ path, pid: process.pid });
    await holdStartLock(path, async () => {}).catch(() => {});

    expect(await takeStartLock({ path, now })).toBe(true);
  });
});

describe('recordStartPid', () => {
  it('keeps what the lock already says', async ({ tempDir }) => {
    const path = join(tempDir, 'a.starting');
    await takeStartLock({ path, now });

    await recordStartPid({ path, pid: 77 });

    expect(await readStartLock(path)).toMatchObject({ pid: process.pid, childPid: 77 });
  });

  it('does not bring back a lock the child already released', async ({ tempDir }) => {
    const path = join(tempDir, 'a.starting');

    await recordStartPid({ path, pid: 77 });

    expect(existsSync(path)).toBe(false);
  });
});

describe('releaseStartLock', () => {
  it('removes the lock, and is fine when it is gone', async ({ tempDir }) => {
    const path = join(tempDir, 'a.starting');
    await takeStartLock({ path, now });

    await releaseStartLock(path);
    await releaseStartLock(path);

    expect(existsSync(path)).toBe(false);
  });
});

describe('holdStartLock', () => {
  it('releases the lock when the work releases it, and only then', async ({ tempDir }) => {
    const path = join(tempDir, 'a.starting');
    await takeStartLock({ path, now });

    await holdStartLock(path, async (release) => {
      expect(existsSync(path)).toBe(true);
      await release();
      expect(existsSync(path)).toBe(false);
      // Another start takes it now: the work ending must leave that one be.
      await takeStartLock({ path, now });
    });

    expect(existsSync(path)).toBe(true);
  });

  it('marks the lock failed with the error when the work throws before releasing', async ({
    tempDir,
  }) => {
    const path = join(tempDir, 'a.starting');
    await takeStartLock({ path, now });

    await expect(
      holdStartLock(path, async () => {
        throw new Error('no config');
      }),
    ).rejects.toThrow('no config');
    expect(await readStartLock(path)).toMatchObject({
      pid: process.pid,
      failed: { reason: 'no config', at: expect.any(String) },
    });
  });

  it('marks the lock failed with no reason when the work returns before releasing', async ({
    tempDir,
  }) => {
    const path = join(tempDir, 'a.starting');
    await takeStartLock({ path, now });

    await holdStartLock(path, async () => 1);

    expect(await readStartLock(path)).toMatchObject({ failed: { reason: null } });
  });

  it('leaves a lock the work released alone when it then throws', async ({ tempDir }) => {
    const path = join(tempDir, 'a.starting');
    await takeStartLock({ path, now });

    await holdStartLock(path, async (release) => {
      await release();
      throw new Error('late');
    }).catch(() => {});

    expect(existsSync(path)).toBe(false);
  });

  it('runs the work without a lock', async () => {
    await expect(holdStartLock(null, async () => 7)).resolves.toBe(7);
  });
});
