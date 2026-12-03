interface Settled<R> {
  readonly index: number;
  readonly result: R | Error;
}

interface Running<R> {
  readonly index: number;
  readonly settled: Promise<Settled<R>>;
}

interface PoolState<T, R> {
  readonly queue: readonly (readonly [number, T])[];
  readonly running: readonly Running<R>[];
  readonly done: readonly Settled<R>[];
}

const toError = (error: unknown) => (error instanceof Error ? error : new Error(String(error)));

export const runPool = async <T, R>(
  { items, limit }: { items: readonly T[]; limit: number },
  worker: (item: T) => Promise<R>,
): Promise<readonly (R | Error)[]> => {
  const start = ([index, item]: readonly [number, T]): Running<R> => ({
    index,
    settled: worker(item).then(
      (result) => ({ index, result }),
      (error: unknown) => ({ index, result: toError(error) }),
    ),
  });

  const step = async ({
    queue,
    running,
    done,
  }: PoolState<T, R>): Promise<readonly Settled<R>[]> => {
    const [next, ...rest] = queue;
    if (next !== undefined && running.length < limit) {
      return step({ queue: rest, running: [...running, start(next)], done });
    }
    if (running.length === 0) {
      return done;
    }
    const finished = await Promise.race(running.map(({ settled }) => settled));
    return step({
      queue,
      running: running.filter(({ index }) => index !== finished.index),
      done: [...done, finished],
    });
  };

  const settled = await step({
    queue: items.map((item, index) => [index, item] as const),
    running: [],
    done: [],
  });
  return [...settled].sort((a, b) => a.index - b.index).map(({ result }) => result);
};
