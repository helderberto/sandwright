import { DASHBOARD_THEMES, MACHINE_FILE } from './constants.ts';
import { asRecord, rejectUnknownKeys } from './parse-fields.ts';
import type { DashboardConfig } from './types.ts';

export const parseDashboard = (value: unknown): DashboardConfig => {
  const raw = asRecord({ file: MACHINE_FILE, path: 'dashboard', value });
  rejectUnknownKeys({ file: MACHINE_FILE, raw, allowed: ['theme'] });
  if (raw.theme === undefined) {
    return {};
  }
  const theme = DASHBOARD_THEMES.find((id) => id === raw.theme);
  if (theme === undefined) {
    throw new Error(
      `${MACHINE_FILE}: dashboard.theme must be one of ${DASHBOARD_THEMES.join(', ')}`,
    );
  }
  return { theme };
};
