// Rejects as soon as the signal aborts, so sandwright stop and the budget also end a check.
export const abortable = <T>({ signal, work }: { signal: AbortSignal; work: Promise<T> }) =>
  new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason as Error);
    if (signal.aborted) {
      onAbort();
      return;
    }
    signal.addEventListener('abort', onAbort, { once: true });
    work.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
  });
