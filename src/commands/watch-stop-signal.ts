interface Signals {
  readonly once: (event: 'SIGINT' | 'SIGTERM', listener: () => void) => unknown;
}

// 128 plus SIGTERM's number, as a shell reports a process the signal killed.
const TERM_EXIT_CODE = 143;

// Ctrl-C stops the watch and its batches, saved as stopped.
// SIGTERM, from a service restart, logout or reboot, ends it at once, as a crash would.
// Its runs stay interrupted, so the next sandwright resume continues them on the new code.
export const watchStopSignal = ({
  signals,
  exit,
}: {
  signals: Signals;
  exit: (code: number) => void;
}) => {
  const stopping = new AbortController();
  signals.once('SIGINT', () => stopping.abort());
  signals.once('SIGTERM', () => exit(TERM_EXIT_CODE));
  return stopping.signal;
};
