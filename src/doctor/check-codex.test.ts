import { checkCodex } from './check-codex.ts';

describe('checkCodex', () => {
  it('passes with the version codex prints', async () => {
    const exec = vi.fn(async () => ({
      ok: true,
      stdout: 'codex-cli 0.58.0\n',
      error: '',
      missing: false,
    }));

    await expect(checkCodex({ exec })).resolves.toMatchObject({
      id: 'codex',
      status: 'ok',
      detail: 'codex-cli 0.58.0',
    });
    expect(exec).toHaveBeenCalledWith({ bin: 'codex', args: ['--version'] });
  });

  it('fails with the install command when codex is missing', async () => {
    const exec = async () => ({ ok: false, stdout: '', error: 'ENOENT', missing: true });

    await expect(checkCodex({ exec })).resolves.toMatchObject({
      status: 'fail',
      detail: 'codex is not installed',
      fix: 'install Codex: npm install -g @openai/codex',
    });
  });

  it('fails with the error when codex is installed but broken', async () => {
    const exec = async () => ({ ok: false, stdout: '', error: 'boom', missing: false });

    await expect(checkCodex({ exec })).resolves.toMatchObject({
      status: 'fail',
      detail: 'codex --version failed: boom',
    });
  });
});
