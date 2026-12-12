import { NOTIFIER_NAME, notifierApp } from '#/notify';
import { ok, warn } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

const ID = 'notifications';
const LABEL = 'Notifications';

const checkLinux = async (exec: DoctorDeps['exec']) => {
  const found = await exec({ bin: 'notify-send', args: ['--version'] });
  return found.missing
    ? warn({
        id: ID,
        label: LABEL,
        detail: 'none: notify-send is not installed',
        fix: 'install libnotify, which has notify-send',
      })
    : ok({ id: ID, label: LABEL, detail: 'notify-send' });
};

// Which sender shows the notification when a batch ends.
export const checkNotifier = async ({
  platform,
  home,
  exists,
  exec,
}: Pick<DoctorDeps, 'exec' | 'exists'> & {
  platform: NodeJS.Platform;
  home: string;
}): Promise<CheckResult> => {
  if (platform !== 'darwin') {
    return checkLinux(exec);
  }
  const app = notifierApp(home);
  if (await exists(app)) {
    return ok({ id: ID, label: LABEL, detail: `${NOTIFIER_NAME}, at ${app}` });
  }
  return warn({
    id: ID,
    label: LABEL,
    detail: 'osascript: notifications show as Script Editor',
    fix: `sandwright doctor --fix builds the ${NOTIFIER_NAME} app (needs xcode-select --install)`,
  });
};
