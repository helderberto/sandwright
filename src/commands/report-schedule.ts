const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// Ticks now and every interval. A failed tick warns and the next one tries again.
export const startReportSchedule = ({
  tick,
  intervalMs,
}: {
  tick: () => Promise<unknown>;
  intervalMs: number;
}): (() => void) => {
  const run = () => {
    tick().catch((error: unknown) => console.warn(`Morning report: ${message(error)}`));
  };
  run();
  const timer = setInterval(run, intervalMs);
  return () => clearInterval(timer);
};
