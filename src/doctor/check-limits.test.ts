import { checkLimits } from './check-limits.ts';

const answer = (stdout: string, ok = true) => ({
  ok,
  stdout,
  error: ok ? '' : 'Failed to connect to bus',
  missing: false,
});

const execWith = (probe: ReturnType<typeof answer>, controllers: ReturnType<typeof answer>) =>
  vi.fn(async ({ bin }: { bin: string }) => (bin === 'systemd-run' ? probe : controllers));

describe('checkLimits', () => {
  it('passes when the user manager can start a scope with cpu and memory', async () => {
    const exec = execWith(answer(''), answer('cpuset cpu io memory pids\n'));

    expect(await checkLimits({ exec, platform: 'linux', uid: 1000 })).toMatchObject({
      id: 'limits',
      status: 'ok',
      detail: 'runs can get CPU and memory limits through systemd-run --user --scope',
    });
    expect(exec).toHaveBeenCalledWith({
      bin: 'systemd-run',
      args: ['--user', '--scope', '--quiet', '--', 'true'],
    });
  });

  it('warns, with the fix, when the user manager is not running', async () => {
    const exec = execWith(answer('', false), answer(''));

    expect(await checkLimits({ exec, platform: 'linux', uid: 1000 })).toMatchObject({
      status: 'warn',
      detail:
        "the user's systemd manager is not running, so runs have no CPU or memory limits: Failed to connect to bus",
      fix: expect.stringContaining('loginctl enable-linger'),
    });
  });

  it('fails, with the fix, when limits are set and the user manager is not running', async () => {
    const exec = execWith(answer('', false), answer(''));

    expect(await checkLimits({ exec, platform: 'linux', uid: 1000, limited: true })).toMatchObject({
      status: 'fail',
      detail: expect.stringContaining('runs are refused'),
      fix: expect.stringContaining('loginctl enable-linger'),
    });
  });

  it('warns when the manager does not hand cpu or memory to user scopes', async () => {
    const exec = execWith(answer(''), answer('pids\n'));

    const result = await checkLimits({ exec, platform: 'linux', uid: 1000 });

    expect(result).toMatchObject({ status: 'warn', fix: expect.stringContaining('Delegate=') });
    expect(result.detail).toContain('cpu, memory');
    expect(exec).toHaveBeenCalledWith({
      bin: 'cat',
      args: ['/sys/fs/cgroup/user.slice/user-1000.slice/user@1000.service/cgroup.controllers'],
    });
  });

  it('does not warn when the controllers file cannot be read', async () => {
    const exec = execWith(answer(''), answer('', false));

    expect(await checkLimits({ exec, platform: 'linux', uid: 1000 })).toMatchObject({
      status: 'ok',
    });
  });

  it('says plainly what macOS cannot enforce', async () => {
    const exec = vi.fn();

    expect(await checkLimits({ exec, platform: 'darwin', uid: 501 })).toMatchObject({
      status: 'ok',
      detail: 'macOS has no cgroups: cpuQuota only lowers priority, and memoryMax is not enforced',
    });
    expect(exec).not.toHaveBeenCalled();
  });
});
