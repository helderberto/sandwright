import { SCOPE_PROBE_ARGS } from '#/sandbox';
import { fail, ok, warn } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

const ID = 'limits';
const LABEL = 'Run limits';
const NEEDED = ['cpu', 'memory'] as const;

const MANAGER_FIX =
  'sudo loginctl enable-linger $USER, then log in again through ssh or the console so XDG_RUNTIME_DIR and the user bus exist. Check systemctl --user status';

const DELEGATE_FIX =
  'sudo systemctl edit user@.service, add [Service] and Delegate=cpu cpuset io memory pids, then log in again';

const controllersFile = (uid: number) =>
  `/sys/fs/cgroup/user.slice/user-${uid}.slice/user@${uid}.service/cgroup.controllers`;

// Without the user manager, a run with limits is refused. Without limits it starts jailed.
export const checkLimits = async ({
  exec,
  platform,
  uid,
  limited = false,
}: Pick<DoctorDeps, 'exec'> & {
  platform: NodeJS.Platform;
  uid: number | null;
  // cpuQuota or memoryMax is set, so a run can't start without the manager.
  limited?: boolean;
}): Promise<CheckResult> => {
  if (platform !== 'linux') {
    return ok({
      id: ID,
      label: LABEL,
      detail: 'macOS has no cgroups: cpuQuota only lowers priority, and memoryMax is not enforced',
    });
  }
  const probe = await exec({ bin: 'systemd-run', args: [...SCOPE_PROBE_ARGS] });
  if (!probe.ok && limited) {
    return fail({
      id: ID,
      label: LABEL,
      detail: `cpuQuota or memoryMax is set but the user's systemd manager is not running, so runs are refused: ${probe.error}`,
      fix: MANAGER_FIX,
    });
  }
  if (!probe.ok) {
    return warn({
      id: ID,
      label: LABEL,
      detail: `the user's systemd manager is not running, so runs have no CPU or memory limits: ${probe.error}`,
      fix: MANAGER_FIX,
    });
  }
  const controllers =
    uid === null ? null : await exec({ bin: 'cat', args: [controllersFile(uid)] });
  const missing =
    controllers?.ok === true
      ? NEEDED.filter((name) => !controllers.stdout.split(/\s+/).includes(name))
      : [];
  if (missing.length > 0) {
    return warn({
      id: ID,
      label: LABEL,
      detail: `the user manager does not hand ${missing.join(', ')} to scopes, so that limit has no effect`,
      fix: DELEGATE_FIX,
    });
  }
  return ok({
    id: ID,
    label: LABEL,
    detail: 'runs can get CPU and memory limits through systemd-run --user --scope',
  });
};
