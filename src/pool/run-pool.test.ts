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

describe('runPool hold', () => {
  // Items sharing a first letter hold each other: d1 holds d2 while it runs.
  const hold = (item: string, running: readonly string[]) =>
    running.find((other) => other[0] === item[0]) ?? null;

  it('starts a later item while the next one is held, and the held one once its holder ends', async () => {
    const { worker, started, finish } = manualWorker(['d1', 'd2', 'h1', 'x'] as const);
    const onHold = vi.fn();

    const pending = runPool(
      { items: ['d1', 'd2', 'h1', 'x'] as const, limit: 3, hold, onHold },
      worker,
    );
    await settle();
    expect(started()).toEqual(['d1', 'h1', 'x']);
    expect(onHold).not.toHaveBeenCalled();

    await finish('x');
    expect(started()).toEqual(['d1', 'h1', 'x']);
    expect(onHold).toHaveBeenCalledExactlyOnceWith('d2', 'd1');

    await finish('d1');
    expect(started()).toEqual(['d1', 'h1', 'x', 'd2']);

    await finish('d2');
    await finish('h1');
    await expect(pending).resolves.toEqual(['d1', 'd2', 'h1', 'x']);
  });

  it('names the new holder when the area passes to another held item', async () => {
    const { worker, started, finish } = manualWorker(['d1', 'd2', 'd3'] as const);
    const onHold = vi.fn();

    const pending = runPool({ items: ['d1', 'd2', 'd3'] as const, limit: 3, hold, onHold }, worker);
    await settle();
    expect(started()).toEqual(['d1']);
    expect(onHold.mock.calls).toEqual([
      ['d2', 'd1'],
      ['d3', 'd1'],
    ]);

    await finish('d1');
    expect(started()).toEqual(['d1', 'd2']);
    expect(onHold).toHaveBeenLastCalledWith('d3', 'd2');
    expect(onHold).toHaveBeenCalledTimes(3);

    await finish('d2');
    await finish('d3');
    await expect(pending).resolves.toEqual(['d1', 'd2', 'd3']);
  });

  it('runs items the hold never holds as without one', async () => {
    const { worker, started, finish } = manualWorker(['a', 'b'] as const);

    const pending = runPool({ items: ['a', 'b'] as const, limit: 2, hold: () => null }, worker);
    await settle();
    expect(started()).toEqual(['a', 'b']);

    await finish('a');
    await finish('b');
    await expect(pending).resolves.toEqual(['a', 'b']);
  });
});
