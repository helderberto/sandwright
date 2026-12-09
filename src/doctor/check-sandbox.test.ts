import { checkSandbox } from './check-sandbox.ts';
import type { DoctorExec, ExecResult } from './types.ts';

const passed = (stdout = ''): ExecResult => ({ ok: true, stdout, error: '', missing: false });
const failed = (error: string, missing = false): ExecResult => ({
  ok: false,
  stdout: '',
  error,
  missing,
});

const execBy =
  (answers: Readonly<Record<string, ExecResult>>): DoctorExec =>
  async ({ bin, args }) =>
    answers[[bin, ...args].join(' ')] ?? failed('unexpected command');

const exists = async () => true;

describe('checkSandbox', () => {
  describe('bwrap', () => {
    it('passes when bwrap starts a real sandbox', async () => {
      const exec = vi.fn(
        execBy({
          'bwrap --version': passed('bubblewrap 0.9.0'),
          'bwrap --ro-bind / / --dev /dev --proc /proc true': passed(),
        }),
      );

      await expect(
        checkSandbox({ sandbox: 'bwrap', platform: 'linux', exec, exists }),
      ).resolves.toEqual({
        id: 'sandbox',
        label: 'Sandbox',
        status: 'ok',
        detail: 'bwrap can start a sandbox',
        fix: null,
      });
      expect(exec).toHaveBeenCalledTimes(2);
    });

    it('fails with the install command when bwrap is missing', async () => {
      const exec = execBy({ 'bwrap --version': failed('spawn bwrap ENOENT', true) });

      await expect(
        checkSandbox({ sandbox: 'bwrap', platform: 'linux', exec, exists }),
      ).resolves.toMatchObject({
        status: 'fail',
        detail: 'bwrap is not installed',
        fix: expect.stringContaining('sudo apt install bubblewrap'),
      });
    });

    it('fails with the error when the smoke test fails', async () => {
      const exec = execBy({
        'bwrap --version': passed('bubblewrap 0.9.0'),
        'bwrap --ro-bind / / --dev /dev --proc /proc true': failed(
          'bwrap: setting up uid map: Permission denied',
        ),
      });

      await expect(
        checkSandbox({ sandbox: 'bwrap', platform: 'linux', exec, exists }),
      ).resolves.toMatchObject({
        status: 'fail',
        detail: "bwrap can't start a sandbox: bwrap: setting up uid map: Permission denied",
        fix: expect.stringContaining('user namespaces'),
      });
    });
  });

  describe('seatbelt', () => {
    it('passes on macOS 14 or later with sandbox-exec', async () => {
      const exec = execBy({ 'sw_vers -productVersion': passed('15.2\n') });

      await expect(
        checkSandbox({ sandbox: 'seatbelt', platform: 'darwin', exec, exists }),
      ).resolves.toMatchObject({ status: 'ok', detail: 'seatbelt on macOS 15.2' });
    });

    it('fails on an older macOS', async () => {
      const exec = execBy({ 'sw_vers -productVersion': passed('13.6.1') });

      await expect(
        checkSandbox({ sandbox: 'seatbelt', platform: 'darwin', exec, exists }),
      ).resolves.toMatchObject({
        status: 'fail',
        detail: 'seatbelt needs macOS 14 or later, found 13.6.1',
      });
    });

    it('fails when sandbox-exec is missing', async () => {
      const exec = execBy({ 'sw_vers -productVersion': passed('14.5') });
      const none = vi.fn(async () => false);

      await expect(
        checkSandbox({ sandbox: 'seatbelt', platform: 'darwin', exec, exists: none }),
      ).resolves.toMatchObject({ status: 'fail', detail: expect.stringContaining('sandbox-exec') });
      expect(none).toHaveBeenCalledWith('/usr/bin/sandbox-exec');
    });

    it('fails off macOS, pointing at bwrap', async () => {
      await expect(
        checkSandbox({ sandbox: 'seatbelt', platform: 'linux', exec: execBy({}), exists }),
      ).resolves.toMatchObject({
        status: 'fail',
        fix: 'set "sandbox": "bwrap" in ~/.config/sandwright/config.json',
      });
    });
  });

  describe('sandwright', () => {
    it("checks sandwright's own sandbox, not Sandcastle's", async () => {
      const exec = execBy({
        'bwrap --version': passed('bubblewrap 0.9.0'),
        'bwrap --unshare-all --die-with-parent --ro-bind / / true': passed(),
      });

      await expect(
        checkSandbox({ sandbox: 'sandwright', platform: 'linux', exec, exists }),
      ).resolves.toMatchObject({ status: 'ok', detail: 'sandwright sandbox on bubblewrap 0.9.0' });
    });
  });
});
