import { join } from 'node:path';
import { MACHINE_PATHS } from './constants.ts';

const STATE_DIR = join(MACHINE_PATHS.home, '.local', 'state', 'sandwright');

// When the report last went out, so a restart doesn't send it twice.
export const REPORT_FILE = join(STATE_DIR, 'report.json');

// The last few reports, for the dashboard's Report view.
export const REPORTS_FILE = join(STATE_DIR, 'reports.json');
