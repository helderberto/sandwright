import { vmSize } from './vm-size.ts';
import type { VmExec } from './probe-vm.ts';

const listing = (fields: object) =>
  JSON.stringify({
    name: 'sandwright',
    status: 'Running',
    sshConfigFile: '/c/ssh.config',
    ...fields,
  });

const exec =
  (stdout: string, ok = true): VmExec =>
  async () => ({ ok, stdout, error: '', missing: false });

describe('vmSize', () => {
  it('is the CPUs and memory of the running VM', async () => {
    const size = await vmSize({ exec: exec(listing({ cpus: 4, memory: 6 * 1024 ** 3 })) });

    expect(size).toEqual({ cpus: 4, memoryMb: 6144 });
  });

  it('is null when the VM is stopped, unlisted or limactl fails', async () => {
    await expect(vmSize({ exec: exec(listing({ status: 'Stopped' })) })).resolves.toBeNull();
    await expect(vmSize({ exec: exec('') })).resolves.toBeNull();
    await expect(vmSize({ exec: exec('boom', false) })).resolves.toBeNull();
  });
});
