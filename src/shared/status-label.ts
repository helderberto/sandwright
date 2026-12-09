import { RUN_STATUS } from './constants.ts';
import type { RunPhase, RunRecord } from './types.ts';

const PHASE_LABEL = {
  setup: 'setting up',
  working: 'working',
  checking: 'checking',
  reviewing: 'reviewing',
  waiting: 'waiting',
} as const satisfies Record<RunPhase, string>;

// A run's status, with its phase while it runs, as in "running (checking)".
export const statusLabel = (record: Pick<RunRecord, 'status' | 'phase'>): string =>
  record.status === RUN_STATUS.running && record.phase !== null
    ? `${record.status} (${PHASE_LABEL[record.phase]})`
    : record.status;
