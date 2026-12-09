import { servicePath } from '#/service';
import { ok, warn } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

const ID = 'service';
const LABEL = 'Login service';

// Opt-in on a desktop: not installed is a choice. On a headless host nothing else restarts a batch.
export const checkService = async ({
  platform,
  home,
  exists,
  headless = false,
}: Pick<DoctorDeps, 'exists'> & {
  platform: NodeJS.Platform;
  home: string;
  headless?: boolean;
}): Promise<CheckResult> => {
  const path = servicePath({ platform, home });
  if (path === null) {
    return ok({ id: ID, label: LABEL, detail: 'not available on this platform' });
  }
  const installed = await exists(path);
  if (headless && !installed) {
    return warn({
      id: ID,
      label: LABEL,
      detail: 'not installed: the watch and dashboard stop when nobody is logged in',
      fix: 'sandwright service install',
    });
  }
  return ok({
    id: ID,
    label: LABEL,
    detail: installed
      ? `installed: resumes batches at login (${path})`
      : 'not installed: sandwright service install resumes batches after a restart',
  });
};
