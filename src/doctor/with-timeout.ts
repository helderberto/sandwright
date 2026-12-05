const SECOND_MS = 1000;

// Settles with the task's value, or with the fallback when it throws or outlasts the timeout.
export const withTimeout = <T>({
  task,
  timeoutMs,
  fallback,
}: {
  task: () => Promise<T>;
  timeoutMs: number;
  fallback: (reason: string) => T;
}): Promise<T> =>
  new Promise<T>((resolve) => {
    const timer = setTimeout(
      () => resolve(fallback(`no answer within ${timeoutMs / SECOND_MS}s`)),
      timeoutMs,
    );
    Promise.resolve()
      .then(task)
      .then(resolve, (error: unknown) =>
        resolve(fallback(error instanceof Error ? error.message : String(error))),
      )
      .finally(() => clearTimeout(timer));
  });
