import { servicePath } from '#/service';
import { ok } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

const ID = 'service';
const LABEL = 'Login service';

// Opt-in: not installed is a choice, never a warning.
export const checkService = async ({
  platform,
  home,
  exists,
}: Pick<DoctorDeps, 'exists'> & {
  platform: NodeJS.Platform;
  home: string;
}): Promise<CheckResult> => {
  const path = servicePath({ platform, home });
  if (path === null) {
    return ok({ id: ID, label: LABEL, detail: 'not available on this platform' });
  }
  return ok({
    id: ID,
    label: LABEL,
    detail: (await exists(path))
      ? `installed: resumes batches at login (${path})`
      : 'not installed: sandwright service install resumes batches after a restart',
  });
};
