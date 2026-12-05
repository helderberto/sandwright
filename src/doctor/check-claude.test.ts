import { checkClaude } from './check-claude.ts';

describe('checkClaude', () => {
  it('passes with the version claude prints', async () => {
    const exec = vi.fn(async () => ({
      ok: true,
      stdout: '2.1.0 (Claude Code)\n',
      error: '',
      missing: false,
    }));

    await expect(checkClaude({ exec })).resolves.toMatchObject({
      id: 'claude',
      status: 'ok',
      detail: '2.1.0 (Claude Code)',
    });
    expect(exec).toHaveBeenCalledWith({ bin: 'claude', args: ['--version'] });
  });

  it('fails with the install link when claude is missing', async () => {
    const exec = async () => ({ ok: false, stdout: '', error: 'ENOENT', missing: true });

    await expect(checkClaude({ exec })).resolves.toMatchObject({
      status: 'fail',
      detail: 'claude is not installed',
      fix: 'install Claude Code: https://docs.claude.com/en/docs/claude-code',
    });
  });

  it('fails with the error when claude is installed but broken', async () => {
    const exec = async () => ({ ok: false, stdout: '', error: 'boom', missing: false });

    await expect(checkClaude({ exec })).resolves.toMatchObject({
      status: 'fail',
      detail: 'claude --version failed: boom',
    });
  });
});
