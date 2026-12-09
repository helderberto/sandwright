import { fail, ok } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

const ID = 'linger';
const LABEL = 'Lingering';

// Without lingering, systemd stops the user's service when the last session ends.
export const checkLinger = async ({
  exec,
  user,
}: Pick<DoctorDeps, 'exec'> & { user: string }): Promise<CheckResult> => {
  const shown = await exec({ bin: 'loginctl', args: ['show-user', user, '--property=Linger'] });
  if (shown.ok && shown.stdout.trim() === 'Linger=yes') {
    return ok({
      id: ID,
      label: LABEL,
      detail: 'on: the service keeps running with nobody logged in',
    });
  }
  return fail({
    id: ID,
    label: LABEL,
    detail: 'off: the service stops when you log out',
    fix: `sudo loginctl enable-linger ${user}`,
  });
};
