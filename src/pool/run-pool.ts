interface Settled<R> {
  readonly index: number;
  readonly result: R | Error;
}

interface Running<T, R> {
  readonly index: number;
  readonly item: T;
  readonly settled: Promise<Settled<R>>;
}

interface PoolState<T, R, H> {
  readonly queue: readonly (readonly [number, T])[];
  readonly running: readonly Running<T, R>[];
  readonly done: readonly Settled<R>[];
  // What each held item was last reported held by.
  readonly held: readonly (readonly [number, H])[];
}

interface PoolOptions<T, H> {
  readonly items: readonly T[];
  readonly limit: number;
  // What keeps an item from starting beside the running ones, or null when nothing does.
  readonly hold?: (item: T, running: readonly T[]) => H | null;
  // Told each time an item, with a free slot, waits on a new holder. Awaited before the pool waits.
  readonly onHold?: (item: T, holder: H) => Promise<void>;
}

const toError = (error: unknown) => (error instanceof Error ? error : new Error(String(error)));

const sameHolder = <H>(a: H | undefined, b: H) => JSON.stringify(a) === JSON.stringify(b);

// Runs the items, limit at a time, in order, skipping past a held item to the next free one.
export const runPool = async <T, R, H = never>(
  { items, limit, hold = () => null, onHold }: PoolOptions<T, H>,
  worker: (item: T) => Promise<R>,
): Promise<readonly (R | Error)[]> => {
  const start = ([index, item]: readonly [number, T]): Running<T, R> => ({
    index,
    item,
    settled: worker(item).then(
      (result) => ({ index, result }),
      (error: unknown) => ({ index, result: toError(error) }),
    ),
  });

  const holdsOf = ({ queue, running }: PoolState<T, R, H>) =>
    queue.map(([index, item]) => ({
      index,
      item,
      holder: hold(
        item,
        running.map((run) => run.item),
      ),
    }));

  const report = async (state: PoolState<T, R, H>): Promise<PoolState<T, R, H>> => {
    const held = holdsOf(state).flatMap(({ index, item, holder }) =>
      holder === null ? [] : [{ index, item, holder }],
    );
    await Promise.all(
      held
        .filter(
          ({ index, holder }) =>
            !sameHolder(state.held.find(([known]) => known === index)?.[1], holder),
        )
        .map(async ({ item, holder }) => onHold?.(item, holder)),
    );
    return { ...state, held: held.map(({ index, holder }) => [index, holder] as const) };
  };

  const step = async (state: PoolState<T, R, H>): Promise<readonly Settled<R>[]> => {
    const { queue, running, done } = state;
    const free = running.length < limit;
    const next = free ? holdsOf(state).find(({ holder }) => holder === null) : undefined;
    if (next !== undefined) {
      return step({
        ...state,
        queue: queue.filter(([index]) => index !== next.index),
        running: [...running, start([next.index, next.item])],
      });
    }
    if (running.length === 0) {
      return done;
    }
    const waiting = free ? await report(state) : state;
    const finished = await Promise.race(running.map(({ settled }) => settled));
    return step({
      ...waiting,
      running: running.filter(({ index }) => index !== finished.index),
      done: [...done, finished],
    });
  };

  const settled = await step({
    queue: items.map((item, index) => [index, item] as const),
    running: [],
    done: [],
    held: [],
  });
  return [...settled].sort((a, b) => a.index - b.index).map(({ result }) => result);
};
