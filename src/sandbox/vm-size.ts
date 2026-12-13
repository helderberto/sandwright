import { parseVmList, type VmSize } from './parse-vm-list.ts';
import type { VmExec } from './probe-vm.ts';
import { VM_NAME } from './vm-constants.ts';

// The CPUs and memory of the running VM, or null when Lima can't say.
export const vmSize = async ({ exec }: { exec: VmExec }): Promise<VmSize | null> => {
  const listed = await exec({ bin: 'limactl', args: ['list', '--json'] });
  if (!listed.ok) {
    return null;
  }
  const state = parseVmList({ stdout: listed.stdout, name: VM_NAME });
  return state.kind === 'running' ? state.size : null;
};
