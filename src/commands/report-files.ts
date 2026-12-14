import { join } from 'node:path';
import { MACHINE_PATHS } from './constants.ts';

const STATE_DIR = join(MACHINE_PATHS.home, '.local', 'state', 'sandwright');

// When the report last went out, so a restart doesn't send it twice.
export const REPORT_FILE = join(STATE_DIR, 'report.json');

// The readiness checks failing at the last poll, so a restart doesn't alert twice.
export const READINESS_FILE = join(STATE_DIR, 'readiness.json');

// Where web push keeps its key pair and its subscriptions. Both are mode 600.
export const PUSH_FILES = {
  keysFile: join(STATE_DIR, 'push-keys.json'),
  subscriptionsFile: join(STATE_DIR, 'push.json'),
};
