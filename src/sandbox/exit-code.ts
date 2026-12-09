import { constants } from 'node:os';

const SIGNAL_BASE = 128;

// A signal-killed command reports 128 plus the signal, as a shell does, never success.
export const exitCodeOf = ({
  code,
  signal,
}: {
  code: number | null;
  signal: NodeJS.Signals | null;
}): number => {
  if (code !== null) {
    return code;
  }
  const number = signal === null ? undefined : constants.signals[signal];
  return number === undefined ? 1 : SIGNAL_BASE + number;
};
