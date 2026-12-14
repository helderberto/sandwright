import { settleReadiness } from '#/doctor';
import { errorMessage } from '#/shared';
import { machineReadiness } from './machine-readiness.ts';
import { readinessToPhones } from './readiness-to-phones.ts';
import { READINESS_FILE } from './report-files.ts';

const READINESS_POLL_MS = 60_000;

// Polls the readiness checks while the dashboard runs, so a failing check shows on it and
// reaches the phones once. The watch can't do this: it is one of the things that may be dead.
export const startReadinessMonitor = (): (() => void) => {
  const poll = () => {
    machineReadiness()
      .then((readiness) =>
        settleReadiness({ readiness, file: READINESS_FILE, alert: readinessToPhones }),
      )
      .catch((error: unknown) => console.warn(`Readiness: ${errorMessage(error)}`));
  };
  poll();
  const timer = setInterval(poll, READINESS_POLL_MS);
  return () => clearInterval(timer);
};
