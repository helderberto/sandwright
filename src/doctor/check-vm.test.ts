import { VM_BOX_DIR as BOX_DIR } from '#/sandbox';
import { checkProjectVm, checkVmSandbox } from './check-vm.ts';
import type { DoctorExec, ExecResult } from './types.ts';

const passed = (stdout = ''): ExecResult => ({ ok: true, stdout, error: '', missing: false });

const listed = (mounts: readonly object[]) =>
  passed(
    JSON.stringify({
      name: 'sandwright',
      status: 'Running',
      hostname: 'lima-sandwright',
      sshConfigFile: '/c/ssh.config',
      config: { mounts },
    }),
  );

const HEALTHY = passed('os Linux\nbwrap bubblewrap 0.12.0\nuserns-ok\nnode-ok\nscope-ok\n');

const execOf =
  (list: ExecResult, probe: ExecResult = HEALTHY): DoctorExec =>
  async ({ bin }) =>
    bin === 'limactl' ? list : probe;

describe('checkVmSandbox', () => {
  it('fails with the install command when limactl is missing', async () => {
    const exec: DoctorExec = async () => ({ ok: false, stdout: '', error: '', missing: true });

    await expect(checkVmSandbox({ exec })).resolves.toMatchObject({
      id: 'vm-sandbox',
      status: 'fail',
      detail: 'limactl is not installed',
      fix: expect.stringContaining('brew install lima'),
    });
  });

  it('fails with the start command when the VM is stopped', async () => {
    const exec = execOf(passed(JSON.stringify({ name: 'sandwright', status: 'Stopped' })));

    await expect(checkVmSandbox({ exec })).resolves.toMatchObject({
      status: 'fail',
      fix: 'limactl start sandwright',
    });
  });

  it('passes for a running VM with Bubblewrap and the box mount', async () => {
    const exec = execOf(listed([{ location: BOX_DIR, mountPoint: BOX_DIR, writable: true }]));

    await expect(checkVmSandbox({ exec })).resolves.toMatchObject({
      status: 'ok',
      detail: expect.stringContaining('bubblewrap 0.12.0'),
    });
  });

  it('reports the VM as running when it is', async () => {
    const exec = execOf(listed([{ location: BOX_DIR, mountPoint: BOX_DIR, writable: true }]));

    await expect(checkVmSandbox({ exec })).resolves.toMatchObject({
      detail: expect.stringContaining('running'),
    });
  });

  it('reports a stopped VM as not running, without starting it', async () => {
    const calls: string[] = [];
    const exec: DoctorExec = async ({ args }) => {
      calls.push(args[0] ?? '');
      return passed(JSON.stringify({ name: 'sandwright', status: 'Stopped' }));
    };

    await expect(checkVmSandbox({ exec })).resolves.toMatchObject({
      status: 'fail',
      detail: expect.stringContaining('is not running (Stopped)'),
    });
    expect(calls).not.toContain('start');
  });

  it('fails when the VM does not exist, with the setup doc', async () => {
    const exec = execOf(passed(''));

    await expect(checkVmSandbox({ exec })).resolves.toMatchObject({
      status: 'fail',
      detail: expect.stringContaining('does not exist'),
      fix: expect.stringContaining('create it'),
    });
  });

  it('warns when the VM has no systemd scope, so run limits cannot hold', async () => {
    const exec = execOf(
      listed([{ location: BOX_DIR, mountPoint: BOX_DIR, writable: true }]),
      passed('os Linux\nbwrap bubblewrap 0.12.0\nuserns-ok\nnode-ok\nscope-none\n'),
    );

    await expect(checkVmSandbox({ exec })).resolves.toMatchObject({ status: 'warn' });
  });
});

describe('checkProjectVm', () => {
  const base = {
    repo: '/w/app',
    platform: 'darwin' as const,
    machineVm: undefined,
    projectVm: undefined,
    servers: [] as readonly string[],
    exec: execOf(listed([])),
  };

  it('has nothing to say on Linux or for a project that needs and asks for nothing', async () => {
    await expect(
      checkProjectVm({ ...base, platform: 'linux', servers: ['Gradle'] }),
    ).resolves.toBeNull();
    await expect(checkProjectVm(base)).resolves.toBeNull();
  });

  it('warns that tests starting servers need the VM mode, with the setup doc', async () => {
    const result = await checkProjectVm({ ...base, servers: ['Gradle'] });

    expect(result).toMatchObject({ id: 'vm-mode', status: 'warn' });
    expect(result?.detail).toContain('Gradle');
    expect(result?.fix).toContain('docs/sandbox-vm.md');
  });

  it('warns when the project asks and the machine does not allow it', async () => {
    const result = await checkProjectVm({ ...base, projectVm: true });

    expect(result).toMatchObject({ status: 'warn', fix: expect.stringContaining('sandbox.vm') });
  });

  it('fails when the repo is not inside a writable mount of the VM', async () => {
    const mounts = [{ location: BOX_DIR, mountPoint: BOX_DIR, writable: true }];
    const result = await checkProjectVm({
      ...base,
      machineVm: true,
      projectVm: true,
      exec: execOf(listed(mounts)),
    });

    expect(result).toMatchObject({ status: 'fail', fix: expect.stringContaining('/w/app') });
  });

  it('passes when the repo is mounted for writing', async () => {
    const mounts = [
      { location: BOX_DIR, mountPoint: BOX_DIR, writable: true },
      { location: '/w', mountPoint: '/w', writable: true },
    ];
    const result = await checkProjectVm({
      ...base,
      machineVm: 'always',
      exec: execOf(listed(mounts)),
    });

    expect(result).toMatchObject({ status: 'ok' });
  });
});
