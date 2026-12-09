import { describeBwrapFailure, installCommand } from '#/sandbox';
import { fail, ok } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

const ID = 'sandbox';
const LABEL = 'Sandbox';

// The same smallest sandbox a run starts first: it fails where unprivileged user namespaces are off.
const PROBE_ARGS = ['--unshare-all', '--die-with-parent', '--ro-bind', '/', '/', 'true'];

const distroInstall = async (exec: DoctorDeps['exec']) => {
  const osRelease = await exec({ bin: 'cat', args: ['/etc/os-release'] });
  return installCommand(osRelease.ok ? osRelease.stdout : '');
};

// sandwright's own sandbox: Bubblewrap on Linux. It never falls back to running with none.
export const checkOwnSandbox = async ({
  platform,
  exec,
}: Pick<DoctorDeps, 'exec'> & { platform: NodeJS.Platform }): Promise<CheckResult> => {
  if (platform !== 'linux') {
    return fail({
      id: ID,
      label: LABEL,
      detail: `the sandwright sandbox runs only on Linux so far, and this is ${platform}`,
      fix: 'set "sandbox": "seatbelt" in ~/.config/sandwright/config.json',
    });
  }
  const version = await exec({ bin: 'bwrap', args: ['--version'] });
  if (!version.ok) {
    return fail({
      id: ID,
      label: LABEL,
      detail: version.missing
        ? 'bwrap is not installed'
        : `bwrap --version failed: ${version.error}`,
      fix: await distroInstall(exec),
    });
  }
  const probe = await exec({ bin: 'bwrap', args: PROBE_ARGS });
  if (!probe.ok) {
    return fail({
      id: ID,
      label: LABEL,
      detail: `bwrap can't start a sandbox: ${probe.error}`,
      fix: describeBwrapFailure(probe.error).fix,
    });
  }
  return ok({
    id: ID,
    label: LABEL,
    detail: `sandwright sandbox on ${version.stdout.trim()}`,
  });
};
