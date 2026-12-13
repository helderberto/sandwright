import { resolveVm } from '#/config';
import { isMounted, probeVm, SETUP_DOC, VM_NAME } from '#/sandbox';
import { checkOwnSandbox } from './check-own-sandbox.ts';
import { fail, ok, warn } from './result.ts';
import type { CheckResult, DoctorExec } from './types.ts';

const ID = 'vm-sandbox';
const LABEL = 'VM sandbox';

// The VM mode's own check: Lima, a running VM, and Bubblewrap and node inside it. A run in the VM
// mode never falls back to Seatbelt, so any gap here fails.
export const checkVmSandbox = async ({ exec }: { exec: DoctorExec }): Promise<CheckResult> => {
  const probe = await probeVm({ exec });
  if (!probe.ok) {
    return fail({ id: ID, label: LABEL, detail: probe.detail, fix: probe.fix });
  }
  const detail = `sandwright sandbox on ${probe.facts.bwrap ?? 'bubblewrap'}, in the running Lima VM "${VM_NAME}"`;
  return probe.facts.scope
    ? ok({ id: ID, label: LABEL, detail })
    : warn({
        id: ID,
        label: LABEL,
        detail: `${detail}, with no systemd user manager: cpuQuota and memoryMax runs are refused`,
        fix: `run loginctl enable-linger inside the VM: limactl shell ${VM_NAME}`,
      });
};

// What this project needs from the VM mode on macOS, or null when there is nothing to say.
export const checkProjectVm = async ({
  repo,
  platform,
  machineVm,
  projectVm,
  servers,
  exec,
}: {
  repo: string;
  platform: NodeJS.Platform;
  machineVm: boolean | 'always' | undefined;
  projectVm: boolean | undefined;
  // The tools in the repo whose tests start local servers.
  servers: readonly string[];
  exec: DoctorExec;
}): Promise<CheckResult | null> => {
  const id = 'vm-mode';
  const label = 'VM mode';
  if (platform !== 'darwin') {
    return null;
  }
  const { on, dropped } = resolveVm({ project: projectVm, machine: machineVm });
  if (dropped) {
    return warn({
      id,
      label,
      detail: 'the project asks for sandbox.vm, but the machine config does not allow it',
      fix: `set sandbox.vm to true in ~/.config/sandwright/config.json, then set up the VM: ${SETUP_DOC}`,
    });
  }
  if (!on) {
    return servers.length === 0
      ? null
      : warn({
          id,
          label,
          detail: `tests start local servers (${servers.join(', ')}), which Seatbelt can't run safely`,
          fix: `set sandbox.vm to true in .sandwright/config.json and in ~/.config/sandwright/config.json, then set up the VM: ${SETUP_DOC}`,
        });
  }
  const probe = await probeVm({ exec });
  if (!probe.ok) {
    return fail({ id, label, detail: probe.detail, fix: probe.fix });
  }
  if (!isMounted({ path: repo, mounts: probe.mounts, writable: true })) {
    return fail({
      id,
      label,
      detail: `${repo} is not inside a folder the VM "${VM_NAME}" mounts for writing`,
      fix: `mount the folder that holds ${repo} in the VM: ${SETUP_DOC}`,
    });
  }
  return ok({ id, label, detail: `runs in the Lima VM "${VM_NAME}"` });
};

// The sandbox checks: sandwright's own, and the VM mode's on macOS when the machine file turns it on.
export const sandboxSpecs = ({
  platform,
  vm,
  exec,
}: {
  platform: NodeJS.Platform;
  vm: boolean | 'always' | undefined;
  exec: DoctorExec;
}) => [
  {
    id: 'sandbox',
    label: 'Sandbox',
    optional: false,
    run: () => checkOwnSandbox({ platform, exec }),
  },
  ...(platform === 'darwin' && vm !== undefined && vm !== false
    ? [{ id: ID, label: LABEL, optional: false, run: () => checkVmSandbox({ exec }) }]
    : []),
];
