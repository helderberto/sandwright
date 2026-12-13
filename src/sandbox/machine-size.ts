import type { VmSize } from './parse-vm-list.ts';
import { probeVm, type VmExec } from './probe-vm.ts';
import { hostExec } from './vm-host-exec.ts';
import { vmSize } from './vm-size.ts';

// Room for one run, sized for the 3 GiB each run budgets: one agent, one check worker.
const ONE_RUN: VmSize = { cpus: 1, memoryMb: 3072 };

// What this machine's runs share: the VM's CPUs and memory in the VM mode on macOS, the host's
// otherwise. A stopped VM starts first. When it won't answer, the size is one run's, never the
// host's, since the host is larger than the VM and its size would oversize agents into an OOM.
export const machineSize = async ({
  vm,
  platform = process.platform,
  host,
  exec = hostExec,
  log = () => {},
}: {
  vm: boolean | 'always' | undefined;
  platform?: NodeJS.Platform;
  host: VmSize;
  exec?: VmExec;
  log?: (line: string) => void;
}): Promise<VmSize> => {
  if (platform !== 'darwin' || vm === undefined || vm === false) {
    return host;
  }
  await probeVm({ exec, start: true });
  const size = await vmSize({ exec });
  if (size === null) {
    log("The VM didn't answer, so runs are sized for one agent. Start it, then run again.");
  }
  return size ?? ONE_RUN;
};
