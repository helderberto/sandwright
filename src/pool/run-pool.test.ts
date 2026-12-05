import { runPool } from './run-pool.ts';

// Lets every already-settled promise run its callbacks.
const settle = () => new Promise((resolve) => setImmediate(resolve));

// Jobs the test finishes by hand, so nothing depends on timers or machine speed.
const manualWorker = <T extends string>(names: readonly T[]) => {
  const jobs = Object.fromEntries(
    names.map((name) => [name, Promise.withResolvers<T>()]),
  ) as Record<T, PromiseWithResolvers<T>>;
  const worker = vi.fn(async (name: T) => jobs[name].promise);
  const started = () => worker.mock.calls.map(([name]) => name);
  const finish = async (name: T) => {
    jobs[name].resolve(name);
    await settle();
  };
  return { worker, started, finish };
};

describe('runPool', () => {
  it('never runs more than the limit at once and keeps input order', async () => {
    const { worker, started, finish } = manualWorker(['a', 'b', 'c', 'd'] as const);

    const pending = runPool({ items: ['a', 'b', 'c', 'd'] as const, limit: 2 }, worker);
    await settle();
    expect(started()).toEqual(['a', 'b']);

    await finish('b');
    expect(started()).toEqual(['a', 'b', 'c']);

    await finish('a');
    expect(started()).toEqual(['a', 'b', 'c', 'd']);

    await finish('d');
    await finish('c');
    await expect(pending).resolves.toEqual(['a', 'b', 'c', 'd']);
  });

  it('keeps going when one worker throws', async () => {
    const worker = async (n: number) => {
      if (n === 1) {
        throw new Error('boom');
      }
      return n;
    };

    await expect(runPool({ items: [1, 2], limit: 1 }, worker)).resolves.toEqual([
      expect.objectContaining({ message: 'boom' }),
      2,
    ]);
  });
});

describe('runPool scheduling', () => {
  it('starts the next item as soon as any lane frees up', async () => {
    const { worker, started, finish } = manualWorker(['slow', 'fast', 'queued'] as const);

    const pending = runPool({ items: ['slow', 'fast', 'queued'] as const, limit: 2 }, worker);
    await settle();
    expect(started()).toEqual(['slow', 'fast']);

    await finish('fast');
    expect(started()).toEqual(['slow', 'fast', 'queued']);

    await finish('queued');
    await finish('slow');
    await expect(pending).resolves.toEqual(['slow', 'fast', 'queued']);
  });
});
