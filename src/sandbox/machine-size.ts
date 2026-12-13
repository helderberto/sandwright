import type { VmSize } from './parse-vm-list.ts';
import type { VmExec } from './probe-vm.ts';
import { hostExec } from './vm-host-exec.ts';
import { vmSize } from './vm-size.ts';

// What this machine's runs share: the VM's CPUs and memory in the VM mode on macOS, the host's
// otherwise.
export const machineSize = async ({
  vm,
  platform = process.platform,
  host,
  exec = hostExec,
}: {
  vm: boolean | 'always' | undefined;
  platform?: NodeJS.Platform;
  host: VmSize;
  exec?: VmExec;
}): Promise<VmSize> => {
  if (platform !== 'darwin' || vm === undefined || vm === false) {
    return host;
  }
  return (await vmSize({ exec })) ?? host;
};
