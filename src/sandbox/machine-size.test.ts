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

  it('starts a stopped VM before it reads the size', async () => {
    const calls: string[] = [];
    const stopped = JSON.stringify({ name: 'sandwright', status: 'Stopped' });
    const starting: VmExec = async ({ bin, args }) => {
      calls.push(`${bin} ${args[0]}`);
      return {
        ok: true,
        stdout: calls.includes('limactl start') ? lima : stopped,
        error: '',
        missing: false,
      };
    };

    const size = await machineSize({ vm: true, platform: 'darwin', host, exec: starting });

    expect(calls).toContain('limactl start');
    expect(size).toEqual({ cpus: 4, memoryMb: 6144 });
  });

  it('is one agent of room, never the host size, when the VM will not answer', async () => {
    const log = vi.fn();

    const size = await machineSize({ vm: 'always', platform: 'darwin', host, exec: down, log });

    expect(size).toEqual({ cpus: 1, memoryMb: 3072 });
    expect(log).toHaveBeenCalledWith(expect.stringContaining('VM'));
  });
});
