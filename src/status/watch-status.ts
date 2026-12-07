// True after the wait, false once the signal aborts it.
const sleep = ({ ms, signal }: { ms: number; signal: AbortSignal }) =>
  new Promise<boolean>((resolve) => {
    const timer = setTimeout(() => resolve(true), ms);
    signal.addEventListener(
      'abort',
      () => {
        clearTimeout(timer);
        resolve(false);
      },
      { once: true },
    );
  });

interface WatchOptions {
  readonly read: () => Promise<readonly string[]>;
  readonly draw: (lines: readonly string[]) => void;
  readonly pollMs: number;
  readonly signal: AbortSignal;
}

const same = (a: readonly string[], b: readonly string[]) =>
  a.length === b.length && a.every((line, i) => line === b[i]);

// Reads every tick, so a run's elapsed time and a dead process show too, and redraws on a change.
const loop = async ({
  options,
  previous,
}: {
  options: WatchOptions;
  previous: readonly string[] | null;
}): Promise<void> => {
  if (options.signal.aborted) {
    return;
  }
  const lines = await options.read();
  if (previous === null || !same(previous, lines)) {
    options.draw(lines);
  }
  const slept = await sleep({ ms: options.pollMs, signal: options.signal });
  if (slept) {
    await loop({ options, previous: lines });
  }
};

export const watchStatus = (options: WatchOptions) => loop({ options, previous: null });
