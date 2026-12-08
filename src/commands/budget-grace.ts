// Aborts ms after the budget runs out, as a timeout, so its runs read "Budget exceeded".
export const budgetGrace = ({ budget, ms }: { budget: AbortSignal | undefined; ms: number }) => {
  const grace = new AbortController();
  const timers = new Set<ReturnType<typeof setTimeout>>();
  const start = () => {
    timers.add(
      setTimeout(() => grace.abort(new DOMException('Budget exceeded', 'TimeoutError')), ms),
    );
  };
  if (budget?.aborted === true) {
    start();
  } else {
    budget?.addEventListener('abort', start, { once: true });
  }
  return {
    signal: grace.signal,
    clear: () => {
      budget?.removeEventListener('abort', start);
      timers.forEach(clearTimeout);
    },
  };
};
