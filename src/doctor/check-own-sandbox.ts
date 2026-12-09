import {
  describeBwrapFailure,
  describeSeatbeltFailure,
  installCommand,
  refusalOfDarwin,
  SEATBELT_PROBE_ARGS,
  SEATBELT_PROBE_BIN,
} from '#/sandbox';
import { fail, ok } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

const ID = 'sandbox';
const LABEL = 'Sandbox';

// The same smallest sandbox a run starts first: it fails where unprivileged user namespaces are off.
const PROBE_ARGS = ['--unshare-all', '--die-with-parent', '--ro-bind', '/', '/', 'true'];

type OwnDeps = Pick<DoctorDeps, 'exec'>;

const distroInstall = async (exec: DoctorDeps['exec']) => {
  const osRelease = await exec({ bin: 'cat', args: ['/etc/os-release'] });
  return installCommand(osRelease.ok ? osRelease.stdout : '');
};

const checkSeatbelt = async ({ exec }: OwnDeps): Promise<CheckResult> => {
  const release = await exec({ bin: 'uname', args: ['-r'] });
  const refusal = refusalOfDarwin(release.ok ? release.stdout.trim() : '');
  if (refusal !== null) {
    return fail({ id: ID, label: LABEL, detail: refusal, fix: 'update macOS to 14 or later' });
  }
  const probe = await exec({ bin: SEATBELT_PROBE_BIN, args: [...SEATBELT_PROBE_ARGS] });
  if (!probe.ok) {
    return fail({
      id: ID,
      label: LABEL,
      detail: `Seatbelt can't start a sandbox: ${probe.error}`,
      fix: describeSeatbeltFailure(probe.error).fix,
    });
  }
  const version = await exec({ bin: 'sw_vers', args: ['-productVersion'] });
  return ok({
    id: ID,
    label: LABEL,
    detail: `sandwright sandbox on Seatbelt, macOS ${version.stdout.trim()}`,
  });
};

const checkBwrap = async ({ exec }: OwnDeps): Promise<CheckResult> => {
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

// sandwright's own sandbox: Bubblewrap on Linux, Seatbelt on macOS. It never falls back to none.
export const checkOwnSandbox = ({
  platform,
  exec,
}: OwnDeps & { platform: NodeJS.Platform }): Promise<CheckResult> => {
  if (platform === 'linux') {
    return checkBwrap({ exec });
  }
  if (platform === 'darwin') {
    return checkSeatbelt({ exec });
  }
  return Promise.resolve(
    fail({
      id: ID,
      label: LABEL,
      detail: `the sandwright sandbox runs only on Linux and macOS, and this is ${platform}`,
      fix: 'set "sandbox": "bwrap" in ~/.config/sandwright/config.json',
    }),
  );
};
