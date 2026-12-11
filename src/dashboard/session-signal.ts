// Aborts with the signal, or as soon as check() fails, which calls onEnd. Checks every ms.
export const sessionSignal = ({
  check,
  ms,
  signal,
  onEnd,
}: {
  check: () => boolean | Promise<boolean>;
  ms: number;
  signal: AbortSignal;
  onEnd: () => void;
}) => {
  const ended = new AbortController();
  const timer = setInterval(() => {
    void Promise.resolve(check())
      .catch(() => false)
      .then((ok) => {
        if (!ok && !ended.signal.aborted) {
          ended.abort();
          onEnd();
        }
      });
  }, ms);
  const both = AbortSignal.any([signal, ended.signal]);
  both.addEventListener('abort', () => clearInterval(timer), { once: true });
  return both;
};
