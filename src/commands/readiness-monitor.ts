import { settleReadiness, type Readiness } from '#/doctor';
import { errorMessage } from '#/shared';
import { machineReadiness } from './machine-readiness.ts';
import { readinessToPhones } from './readiness-to-phones.ts';
import { READINESS_FILE } from './report-files.ts';

const READINESS_POLL_MS = 60_000;

const STARTING: Readiness = {
  ok: false,
  checks: [{ name: 'starting', ok: false, reason: 'the first check has not finished' }],
};

// Polls the readiness checks while the dashboard runs, so a failing check shows on it and
// reaches the phones once. The watch can't do this: it is one of the things that may be dead.
// The endpoint serves the last result, so requests never spawn the checks themselves.
export const startReadinessMonitor = ({
  read = machineReadiness,
  settle = (readiness: Readiness) =>
    settleReadiness({ readiness, file: READINESS_FILE, alert: readinessToPhones }),
}: {
  read?: () => Promise<Readiness>;
  settle?: (readiness: Readiness) => Promise<void>;
} = {}) => {
  const state = { last: STARTING };
  const poll = () => {
    read()
      .then((readiness) => {
        state.last = readiness;
        return settle(readiness);
      })
      .catch((error: unknown) => console.warn(`Readiness: ${errorMessage(error)}`));
  };
  poll();
  const timer = setInterval(poll, READINESS_POLL_MS);
  return { latest: () => state.last, stop: () => clearInterval(timer) };
};
