import { VM_BOX_DIR } from './vm-constants.ts';
import { probeVm, type VmExec, type VmExecResult } from './probe-vm.ts';

const ok = (stdout: string): VmExecResult => ({ ok: true, stdout, error: '', missing: false });
const failed = (error: string): VmExecResult => ({ ok: false, stdout: '', error, missing: false });

const running = (
  mounts: readonly object[] = [{ location: VM_BOX_DIR, mountPoint: VM_BOX_DIR, writable: true }],
) =>
  ok(
    JSON.stringify({
      name: 'sandwright',
      status: 'Running',
      hostname: 'lima-sandwright',
      sshConfigFile: '/c/ssh.config',
      config: { mounts },
    }),
  );

const HEALTHY = 'os Linux\nbwrap bubblewrap 0.12.0\nuserns-ok\nnode-ok\nscope-ok\ndir /usr\n';

const exec =
  ({ list, probe }: { list: VmExecResult; probe?: VmExecResult }): VmExec =>
  async ({ bin }) =>
    bin === 'limactl' ? list : (probe ?? ok(HEALTHY));

describe('probeVm', () => {
  it('is ready for a running VM with Bubblewrap, node and the box mount', async () => {
    const result = await probeVm({ exec: exec({ list: running() }) });
    expect(result).toMatchObject({
      ok: true,
      alias: 'lima-sandwright',
      sshConfig: '/c/ssh.config',
    });
  });

  it('refuses when limactl is missing, and says how to install it', async () => {
    const result = await probeVm({
      exec: exec({ list: { ok: false, stdout: '', error: 'ENOENT', missing: true } }),
    });
    expect(result).toMatchObject({ ok: false, detail: 'limactl is not installed' });
    expect(result).toMatchObject({ fix: expect.stringContaining('brew install lima') });
  });

  it('refuses when the VM does not exist', async () => {
    const result = await probeVm({ exec: exec({ list: ok('') }) });
    expect(result).toMatchObject({ ok: false, detail: expect.stringContaining('does not exist') });
  });

  it('refuses a stopped VM and names the start command', async () => {
    const result = await probeVm({
      exec: exec({ list: ok(JSON.stringify({ name: 'sandwright', status: 'Stopped' })) }),
    });
    expect(result).toMatchObject({ ok: false, fix: 'limactl start sandwright' });
  });

  it('starts a stopped VM when asked to, then goes on', async () => {
    const calls: string[][] = [];
    const stopped = ok(JSON.stringify({ name: 'sandwright', status: 'Stopped' }));
    const started = running();
    const result = await probeVm({
      start: true,
      exec: async ({ bin, args }) => {
        calls.push([bin, ...args]);
        if (bin === 'ssh') {
          return ok(HEALTHY);
        }
        return args[0] === 'start'
          ? ok('')
          : calls.some((c) => c[1] === 'start')
            ? started
            : stopped;
      },
    });
    expect(result).toMatchObject({ ok: true, alias: 'lima-sandwright' });
    expect(calls.filter((c) => c[0] === 'limactl').map((c) => c[1])).toEqual([
      'list',
      'start',
      'list',
    ]);
    expect(calls).toContainEqual(['limactl', 'start', 'sandwright']);
  });

  it('gives the named error when a stopped VM fails to start', async () => {
    const result = await probeVm({
      start: true,
      exec: async ({ args }) =>
        args[0] === 'start'
          ? failed('exiting, status is "Broken"')
          : ok(JSON.stringify({ name: 'sandwright', status: 'Stopped' })),
    });
    expect(result).toMatchObject({
      ok: false,
      detail: expect.stringContaining('is not running (Stopped)'),
      fix: 'limactl start sandwright',
    });
    expect(result).toMatchObject({ detail: expect.stringContaining('exiting, status is') });
  });

  it('leaves a stopped VM stopped unless asked to start it', async () => {
    const calls: string[] = [];
    await probeVm({
      exec: async ({ args }) => {
        calls.push(args[0] ?? '');
        return ok(JSON.stringify({ name: 'sandwright', status: 'Stopped' }));
      },
    });
    expect(calls).not.toContain('start');
  });

  it('refuses a VM that does not mount the box folder for writing', async () => {
    const result = await probeVm({
      exec: exec({
        list: running([{ location: VM_BOX_DIR, mountPoint: VM_BOX_DIR, writable: false }]),
      }),
    });
    expect(result).toMatchObject({ ok: false, detail: expect.stringContaining('for writing') });
  });

  it('refuses when ssh fails', async () => {
    const result = await probeVm({ exec: exec({ list: running(), probe: failed('refused') }) });
    expect(result).toMatchObject({ ok: false, detail: expect.stringContaining('refused') });
  });

  it.each([
    ['os Linux\nbwrap-missing\nuserns-fail x\nnode-ok\n', 'bwrap is not installed'],
    ['os Linux\nbwrap v\nuserns-fail no ns\nnode-ok\n', 'no ns'],
    ['os Linux\nbwrap v\nuserns-ok\nnode-missing\n', 'node is not installed'],
    ['os Darwin\n', 'not a Linux machine'],
  ])('refuses a VM whose probe says %j', async (output, detail) => {
    const result = await probeVm({ exec: exec({ list: running(), probe: ok(output) }) });
    expect(result).toMatchObject({ ok: false, detail: expect.stringContaining(detail) });
  });
});
