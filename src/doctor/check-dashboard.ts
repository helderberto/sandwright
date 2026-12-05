import { join } from 'node:path';
import { DASHBOARD_INDEX } from './constants.ts';
import { ok, warn } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

const ID = 'dashboard';
const LABEL = 'Dashboard';

export const checkDashboard = async ({
  distDir,
  exists,
}: Pick<DoctorDeps, 'exists'> & { distDir: string }): Promise<CheckResult> =>
  (await exists(join(distDir, DASHBOARD_INDEX)))
    ? ok({ id: ID, label: LABEL, detail: 'page built' })
    : warn({
        id: ID,
        label: LABEL,
        detail: 'page not built: sandwright dashboard shows only a placeholder',
        fix: 'npm run dashboard:build, in the sandwright folder',
      });
