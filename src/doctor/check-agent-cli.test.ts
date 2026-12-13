import { claudeCode, codex } from '#/agents';
import { checkAgentCli } from './check-agent-cli.ts';

describe.each([
  {
    agent: claudeCode,
    id: 'claude',
    version: '2.1.0 (Claude Code)',
    fix: 'install Claude Code: https://docs.claude.com/en/docs/claude-code',
  },
  {
    agent: codex,
    id: 'codex',
    version: 'codex-cli 0.58.0',
    fix: 'install Codex: npm install -g @openai/codex',
  },
])('checkAgentCli for $id', ({ agent, id, version, fix }) => {
  it(`passes with the version ${id} prints`, async () => {
    const exec = vi.fn(async () => ({
      ok: true,
      stdout: `${version}\n`,
      error: '',
      missing: false,
    }));

    await expect(checkAgentCli({ agent, exec })).resolves.toMatchObject({
      id,
      status: 'ok',
      detail: version,
    });
    expect(exec).toHaveBeenCalledWith({ bin: id, args: ['--version'] });
  });

  it(`fails with the install hint when ${id} is missing`, async () => {
    const exec = async () => ({ ok: false, stdout: '', error: 'ENOENT', missing: true });

    await expect(checkAgentCli({ agent, exec })).resolves.toMatchObject({
      id,
      status: 'fail',
      detail: `${id} is not installed`,
      fix,
    });
  });

  it(`fails with the error when ${id} is installed but broken`, async () => {
    const exec = async () => ({ ok: false, stdout: '', error: 'boom', missing: false });

    await expect(checkAgentCli({ agent, exec })).resolves.toMatchObject({
      status: 'fail',
      detail: `${id} --version failed: boom`,
    });
  });
});
