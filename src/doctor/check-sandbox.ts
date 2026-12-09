import { SANDBOX, type SandboxKind } from '#/shared';
import { BWRAP_SMOKE_ARGS, LINKS, MIN_MACOS, SANDBOX_EXEC } from './constants.ts';
import { checkOwnSandbox } from './check-own-sandbox.ts';
import { fail, ok } from './result.ts';
import type { CheckResult, DoctorDeps } from './types.ts';

const ID = 'sandbox';
const LABEL = 'Sandbox';

type SandboxDeps = Pick<DoctorDeps, 'exec' | 'exists'>;

const checkSeatbelt = async ({
  platform,
  exec,
  exists,
}: SandboxDeps & { platform: NodeJS.Platform }): Promise<CheckResult> => {
  if (platform !== 'darwin') {
    return fail({
      id: ID,
      label: LABEL,
      detail: `seatbelt runs only on macOS, and this is ${platform}`,
      fix: 'set "sandbox": "bwrap" in ~/.config/sandwright/config.json',
    });
  }
  const release = await exec({ bin: 'sw_vers', args: ['-productVersion'] });
  const version = release.stdout.trim();
  const major = Number(version.split('.')[0]);
  if (!release.ok || !Number.isInteger(major) || major < MIN_MACOS) {
    return fail({
      id: ID,
      label: LABEL,
      detail: `seatbelt needs macOS ${MIN_MACOS} or later, found ${version || 'an unknown version'}`,
      fix: `update macOS to ${MIN_MACOS} or later`,
    });
  }
  if (!(await exists(SANDBOX_EXEC))) {
    return fail({
      id: ID,
      label: LABEL,
      detail: `seatbelt needs ${SANDBOX_EXEC}, which is missing`,
      fix: 'reinstall or update macOS: sandbox-exec ships with it',
    });
  }
  return ok({ id: ID, label: LABEL, detail: `seatbelt on macOS ${version}` });
};

const checkBwrap = async ({ exec }: SandboxDeps): Promise<CheckResult> => {
  const version = await exec({ bin: 'bwrap', args: ['--version'] });
  if (!version.ok) {
    return fail({
      id: ID,
      label: LABEL,
      detail: version.missing
        ? 'bwrap is not installed'
        : `bwrap --version failed: ${version.error}`,
      fix: `sudo apt install bubblewrap (or your distro's bubblewrap package, ${LINKS.bwrap})`,
    });
  }
  const smoke = await exec({ bin: 'bwrap', args: BWRAP_SMOKE_ARGS });
  if (!smoke.ok) {
    return fail({
      id: ID,
      label: LABEL,
      detail: `bwrap can't start a sandbox: ${smoke.error}`,
      fix: 'allow unprivileged user namespaces (on Ubuntu 24.04+, an AppArmor profile for bwrap), then run sandwright doctor again',
    });
  }
  return ok({ id: ID, label: LABEL, detail: 'bwrap can start a sandbox' });
};

export const checkSandbox = ({
  sandbox,
  platform,
  ...deps
}: SandboxDeps & { sandbox: SandboxKind; platform: NodeJS.Platform }): Promise<CheckResult> => {
  if (sandbox === SANDBOX.sandwright) {
    return checkOwnSandbox({ platform, ...deps });
  }
  return sandbox === SANDBOX.seatbelt ? checkSeatbelt({ platform, ...deps }) : checkBwrap(deps);
};
