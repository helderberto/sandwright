import { it } from '#/test-support';
import { stat, utimes, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { withFileLock } from './file-lock.ts';

describe('withFileLock', () => {
  it('runs one holder at a time and releases the lock', async ({ tempDir: dir }) => {
    const lock = join(dir, 'a.lock');
    const events = vi.fn<(event: string) => void>();
    const hold = (name: string) =>
      withFileLock({
        lock,
        work: async () => {
          events(`${name}:in`);
          await new Promise((resolve) => setTimeout(resolve, 40));
          events(`${name}:out`);
        },
      });

    await Promise.all([hold('a'), hold('b')]);

    const order = events.mock.calls.map(([event]) => event);
    expect(order[0]?.endsWith(':in')).toBe(true);
    expect(order[1]?.endsWith(':out')).toBe(true);
    expect(order[0]?.[0]).toBe(order[1]?.[0]);
    await expect(stat(lock)).rejects.toThrow();
  });

  it('releases the lock when the work throws', async ({ tempDir: dir }) => {
    const lock = join(dir, 'a.lock');

    await expect(
      withFileLock({
        lock,
        work: async () => {
          throw new Error('boom');
        },
      }),
    ).rejects.toThrow('boom');
    await expect(stat(lock)).rejects.toThrow();
  });

  it('takes over a lock its holder abandoned long ago', async ({ tempDir: dir }) => {
    const lock = join(dir, 'a.lock');
    await writeFile(lock, '');
    const old = new Date(Date.now() - 120_000);
    await utimes(lock, old, old);

    expect(await withFileLock({ lock, work: async () => 'done' })).toBe('done');
  });
});
