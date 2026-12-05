import { checkGh } from './check-gh.ts';
import type { DoctorExec } from './types.ts';

const execWith =
  (failing: readonly string[]): DoctorExec =>
  async ({ bin, args }) => {
    const command = [bin, ...args].join(' ');
    const ok = !failing.includes(command);
    return { ok, stdout: '', error: ok ? '' : 'failed', missing: false };
  };

describe('checkGh', () => {
  it('passes when gh is installed and signed in', async () => {
    await expect(checkGh({ exec: execWith([]) })).resolves.toMatchObject({
      id: 'gh',
      status: 'ok',
      detail: 'signed in',
    });
  });

  it('warns when gh is not signed in', async () => {
    await expect(checkGh({ exec: execWith(['gh auth status']) })).resolves.toMatchObject({
      status: 'warn',
      detail: 'not signed in: needed only for --issues',
      fix: 'gh auth login',
    });
  });

  it('warns when gh is not installed, without asking about the login', async () => {
    const exec = vi.fn(execWith(['gh --version']));

    await expect(checkGh({ exec })).resolves.toMatchObject({
      status: 'warn',
      fix: 'install the GitHub CLI: https://cli.github.com',
    });
    expect(exec).toHaveBeenCalledTimes(1);
  });
});
