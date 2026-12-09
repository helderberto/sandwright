import { checkOwnSandbox } from './check-own-sandbox.ts';
import type { DoctorExec, ExecResult } from './types.ts';

const passed = (stdout = ''): ExecResult => ({ ok: true, stdout, error: '', missing: false });
const failed = (error: string, missing = false): ExecResult => ({
  ok: false,
  stdout: '',
  error,
  missing,
});

const PROBE = 'bwrap --unshare-all --die-with-parent --ro-bind / / true';

const execBy =
  (answers: Readonly<Record<string, ExecResult>>): DoctorExec =>
  async ({ bin, args }) =>
    answers[[bin, ...args].join(' ')] ?? failed('unexpected command');

const UBUNTU = passed('ID=ubuntu\nID_LIKE=debian\n');

describe('checkOwnSandbox', () => {
  it('passes when bwrap starts the sandbox the run uses', async () => {
    const exec = execBy({ 'bwrap --version': passed('bubblewrap 0.9.0'), [PROBE]: passed() });

    await expect(checkOwnSandbox({ platform: 'linux', exec })).resolves.toMatchObject({
      id: 'sandbox',
      status: 'ok',
      detail: 'sandwright sandbox on bubblewrap 0.9.0',
    });
  });

  it("fails with the distro's install command when bwrap is missing", async () => {
    const exec = execBy({
      'bwrap --version': failed('spawn bwrap ENOENT', true),
      'cat /etc/os-release': passed('ID=fedora\n'),
    });

    await expect(checkOwnSandbox({ platform: 'linux', exec })).resolves.toMatchObject({
      status: 'fail',
      detail: 'bwrap is not installed',
      fix: 'sudo dnf install bubblewrap',
    });
  });

  it('names the AppArmor fix when user namespaces are blocked', async () => {
    const exec = execBy({
      'bwrap --version': passed('bubblewrap 0.9.0'),
      [PROBE]: failed('bwrap: setting up uid map: Permission denied'),
      'cat /etc/os-release': UBUNTU,
    });

    const result = await checkOwnSandbox({ platform: 'linux', exec });

    expect(result.status).toBe('fail');
    expect(result.detail).toContain('uid map');
    expect(result.fix).toMatch(/apparmor_restrict_unprivileged_userns/);
  });

  it('fails off Linux, pointing at the sandbox that runs there', async () => {
    const result = await checkOwnSandbox({ platform: 'darwin', exec: execBy({}) });

    expect(result).toMatchObject({
      status: 'fail',
      detail: 'the sandwright sandbox runs only on Linux so far, and this is darwin',
      fix: 'set "sandbox": "seatbelt" in ~/.config/sandwright/config.json',
    });
  });
});
