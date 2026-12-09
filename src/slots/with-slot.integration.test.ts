import { readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { withSlot } from './with-slot.ts';

// Above any pid macOS or Linux hands out.
const DEAD_PID = 2 ** 30;

const holder = (runId: string) => ({ pid: process.pid, runId });

const slotFiles = async (dir: string) =>
  (await readdir(dir)).filter((name) => name.endsWith('.json'));

describe('withSlot', () => {
  it('runs the work at once when there is no cap', async ({ tempDir }) => {
    const slots = { dir: join(tempDir, 'slots'), max: null };

    await expect(
      withSlot({ slots, holder: holder('a'), signal: new AbortController().signal }, async () => 7),
    ).resolves.toBe(7);
  });

  it('makes two holders take turns when the cap is 1', async ({ tempDir }) => {
    const slots = { dir: tempDir, max: 1, intervalMs: 5 };
    const signal = new AbortController().signal;
    const event = vi.fn();
    const firstMayEnd = Promise.withResolvers<undefined>();
    const firstStarted = Promise.withResolvers<undefined>();

    const first = withSlot({ slots, holder: holder('a'), signal }, async () => {
      event('a start');
      firstStarted.resolve(undefined);
      await firstMayEnd.promise;
      event('a end');
    });
    await firstStarted.promise;
    const second = withSlot({ slots, holder: holder('b'), signal }, async () => {
      event('b start');
    });
    await new Promise((resolve) => setTimeout(resolve, 30));
    firstMayEnd.resolve(undefined);
    await Promise.all([first, second]);

    expect(event.mock.calls.flat()).toEqual(['a start', 'a end', 'b start']);
  });

  it('says once that it waits, only when no slot is free', async ({ tempDir }) => {
    const slots = { dir: tempDir, max: 1, intervalMs: 5 };
    const signal = new AbortController().signal;
    const firstWait = vi.fn(async () => {});
    const secondWait = vi.fn(async () => {});

    const second = await withSlot(
      { slots, holder: holder('a'), signal, onWait: firstWait },
      async () => {
        const waiting = withSlot(
          { slots, holder: holder('b'), signal, onWait: secondWait },
          async () => {},
        );
        await vi.waitFor(() => expect(secondWait).toHaveBeenCalled());
        return { waiting };
      },
    );
    await second.waiting;

    expect(firstWait).not.toHaveBeenCalled();
    expect(secondWait).toHaveBeenCalledOnce();
  });

  it('reclaims a slot whose process is dead', async ({ tempDir }) => {
    await writeFile(join(tempDir, '0.json'), JSON.stringify({ pid: DEAD_PID, runId: 'gone' }));
    const slots = { dir: tempDir, max: 1, intervalMs: 5 };

    await expect(
      withSlot(
        { slots, holder: holder('a'), signal: AbortSignal.timeout(1000) },
        async () => 'ran',
      ),
    ).resolves.toBe('ran');
  });

  it('keeps a slot whose process is alive', async ({ tempDir }) => {
    await writeFile(join(tempDir, '0.json'), JSON.stringify({ pid: process.pid, runId: 'live' }));
    const slots = { dir: tempDir, max: 1, intervalMs: 5 };
    const work = vi.fn(async () => {});

    await withSlot({ slots, holder: holder('a'), signal: AbortSignal.timeout(50) }, work);

    expect(work).toHaveBeenCalledOnce();
    await expect(slotFiles(tempDir)).resolves.toEqual(['0.json']);
  });

  it('frees the slot after the work fails', async ({ tempDir }) => {
    const slots = { dir: tempDir, max: 1 };

    await expect(
      withSlot({ slots, holder: holder('a'), signal: new AbortController().signal }, () =>
        Promise.reject(new Error('boom')),
      ),
    ).rejects.toThrow('boom');
    await expect(slotFiles(tempDir)).resolves.toEqual([]);
  });

  it('frees the slot after the run is stopped', async ({ tempDir }) => {
    const slots = { dir: tempDir, max: 1 };
    const stop = new AbortController();

    const run = withSlot({ slots, holder: holder('a'), signal: stop.signal }, async () => {
      stop.abort(new Error('Stopped'));
      throw stop.signal.reason;
    });

    await expect(run).rejects.toThrow('Stopped');
    await expect(slotFiles(tempDir)).resolves.toEqual([]);
  });

  it('stops waiting when stopped, running the work without a slot', async ({ tempDir }) => {
    await writeFile(join(tempDir, '0.json'), JSON.stringify({ pid: process.pid, runId: 'live' }));
    const slots = { dir: tempDir, max: 1, intervalMs: 5 };
    const stop = new AbortController();

    const run = withSlot(
      { slots, holder: holder('a'), signal: stop.signal },
      async () => 'skipped',
    );
    stop.abort();

    await expect(run).resolves.toBe('skipped');
    await expect(slotFiles(tempDir)).resolves.toEqual(['0.json']);
  });

  it('hands each concurrent holder a different slot below the cap', async ({ tempDir }) => {
    const slots = { dir: tempDir, max: 2, intervalMs: 5 };
    const signal = new AbortController().signal;
    const seen = vi.fn();
    const bothIn = Promise.withResolvers<undefined>();

    const hold = (runId: string) =>
      withSlot({ slots, holder: holder(runId), signal }, async (slot) => {
        seen(slot);
        if (seen.mock.calls.length === 2) {
          bothIn.resolve(undefined);
        }
        await bothIn.promise;
      });
    await Promise.all([hold('a'), hold('b')]);

    expect(seen.mock.calls.flat().sort()).toEqual([0, 1]);
  });

  it('hands out slots without a cap too, the lowest free one', async ({ tempDir }) => {
    const slots = { dir: tempDir, max: null };
    const signal = new AbortController().signal;

    const inner = await withSlot({ slots, holder: holder('a'), signal }, async (outer) => ({
      outer,
      inner: await withSlot({ slots, holder: holder('b'), signal }, async (slot) => slot),
    }));

    expect(inner).toEqual({ outer: 0, inner: 1 });
  });

  it('reuses a slot only after its run ends', async ({ tempDir }) => {
    const slots = { dir: tempDir, max: 2 };
    const signal = new AbortController().signal;

    const second = await withSlot({ slots, holder: holder('a'), signal }, async (first) => ({
      first,
      second: await withSlot({ slots, holder: holder('b'), signal }, async (slot) => slot),
    }));
    const after = await withSlot({ slots, holder: holder('c'), signal }, async (slot) => slot);

    expect(second).toEqual({ first: 0, second: 1 });
    expect(after).toBe(0);
  });

  it('hands null when stopped while waiting', async ({ tempDir }) => {
    await writeFile(join(tempDir, '0.json'), JSON.stringify({ pid: process.pid, runId: 'live' }));
    const stop = new AbortController();

    const run = withSlot(
      { slots: { dir: tempDir, max: 1, intervalMs: 5 }, holder: holder('a'), signal: stop.signal },
      async (slot) => slot,
    );
    stop.abort();

    await expect(run).resolves.toBeNull();
  });
});
