import { hostExec, probeVm, type VmExec } from '#/sandbox';

// What starts the VM, for runs in the VM mode on macOS. Anywhere else there is nothing to start.
export const vmStarter = ({
  vm,
  platform = process.platform,
  exec = hostExec,
}: {
  vm: boolean | undefined;
  platform?: NodeJS.Platform;
  exec?: VmExec;
}) =>
  vm === true && platform === 'darwin' ? { startVm: () => probeVm({ exec, start: true }) } : {};
