import type { VmExec } from '#/sandbox';
import { vmStarter } from './vm-starter.ts';

const exec: VmExec = vi.fn(async () => ({ ok: false, stdout: '', error: 'x', missing: true }));

describe('vmStarter', () => {
  it('has no starter when the runs are not in the VM mode, or not on macOS', () => {
    expect(vmStarter({ vm: undefined, platform: 'darwin' })).toEqual({});
    expect(vmStarter({ vm: true, platform: 'linux' })).toEqual({});
  });

  it('starts a stopped VM through limactl in the VM mode on macOS', async () => {
    const { startVm } = vmStarter({ vm: true, platform: 'darwin', exec });

    await startVm?.();

    expect(exec).toHaveBeenCalledWith(expect.objectContaining({ bin: 'limactl' }));
  });
});
