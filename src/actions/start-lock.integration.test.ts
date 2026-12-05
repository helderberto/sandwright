import { existsSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { holdStartLock, releaseStartLock, takeStartLock } from './start-lock.ts';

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

  it('releases the lock when the work fails before releasing it', async ({ tempDir }) => {
    const path = join(tempDir, 'a.starting');
    await takeStartLock({ path, now });

    await expect(
      holdStartLock(path, async () => {
        throw new Error('no config');
      }),
    ).rejects.toThrow('no config');
    expect(existsSync(path)).toBe(false);
  });

  it('runs the work without a lock', async () => {
    await expect(holdStartLock(null, async () => 7)).resolves.toBe(7);
  });
});
