import { join } from 'node:path';
import { MACHINE_PATHS } from './constants.ts';

const STATE_DIR = join(MACHINE_PATHS.home, '.local', 'state', 'sandwright');

// When the report last went out, so a restart doesn't send it twice.
export const REPORT_FILE = join(STATE_DIR, 'report.json');

// Where web push keeps its key pair and its subscriptions. Both are mode 600.
export const PUSH_FILES = {
  keysFile: join(STATE_DIR, 'push-keys.json'),
  subscriptionsFile: join(STATE_DIR, 'push.json'),
};

// The last few reports, for the dashboard's Report view.
export const REPORTS_FILE = join(STATE_DIR, 'reports.json');
