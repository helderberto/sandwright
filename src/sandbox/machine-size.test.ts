import type { VmExec } from './probe-vm.ts';
import { machineSize } from './machine-size.ts';

const host = { cpus: 8, memoryMb: 16_384 };

const lima = JSON.stringify({
  name: 'sandwright',
  status: 'Running',
  sshConfigFile: '/c/ssh.config',
  cpus: 4,
  memory: 6 * 1024 ** 3,
});

const exec: VmExec = async () => ({ ok: true, stdout: lima, error: '', missing: false });
const down: VmExec = async () => ({ ok: false, stdout: '', error: 'x', missing: true });

describe('machineSize', () => {
  it('is the VM size in the VM mode on macOS', async () => {
    const size = await machineSize({ vm: true, platform: 'darwin', host, exec });

    expect(size).toEqual({ cpus: 4, memoryMb: 6144 });
  });

  it('is the host size when the VM mode is off', async () => {
    await expect(machineSize({ vm: undefined, platform: 'darwin', host, exec })).resolves.toEqual(
      host,
    );
    await expect(machineSize({ vm: false, platform: 'darwin', host, exec })).resolves.toEqual(host);
  });

  it('is the host size off macOS', async () => {
    await expect(machineSize({ vm: true, platform: 'linux', host, exec })).resolves.toEqual(host);
  });

  it('is the host size when the VM does not answer', async () => {
    await expect(
      machineSize({ vm: 'always', platform: 'darwin', host, exec: down }),
    ).resolves.toEqual(host);
  });
});
