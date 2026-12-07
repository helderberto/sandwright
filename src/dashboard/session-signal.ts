// Aborts with the signal, or as soon as check() fails, which calls onEnd. Checks every ms.
export const sessionSignal = ({
  check,
  ms,
  signal,
  onEnd,
}: {
  check: () => boolean;
  ms: number;
  signal: AbortSignal;
  onEnd: () => void;
}) => {
  const ended = new AbortController();
  const timer = setInterval(() => {
    if (!check()) {
      ended.abort();
      onEnd();
    }
  }, ms);
  const both = AbortSignal.any([signal, ended.signal]);
  both.addEventListener('abort', () => clearInterval(timer), { once: true });
  return both;
};
