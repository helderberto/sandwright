import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { readAgentSecrets } from './agent-secrets.ts';

describe('readAgentSecrets', () => {
  it("reads the agent's values from each repo, the machine and the host", async ({ tempDir }) => {
    const repo = join(tempDir, 'app');
    await mkdir(join(repo, '.sandwright'), { recursive: true });
    await writeFile(join(repo, '.sandwright', '.env'), 'GH_TOKEN=repo-gh-token\n');
    const machineEnvFile = join(tempDir, 'env');
    await writeFile(machineEnvFile, 'CLAUDE_CODE_OAUTH_TOKEN=machine-token\n');

    expect(
      readAgentSecrets({
        repos: [repo, join(tempDir, 'gone')],
        machine: { envFile: machineEnvFile, host: { ANTHROPIC_API_KEY: 'host-key' } },
      }),
    ).toEqual(['repo-gh-token', 'machine-token', 'host-key']);
  });

  it('reads the provider keys of an OpenCode run from the env files', async ({ tempDir }) => {
    const repo = join(tempDir, 'app');
    await mkdir(join(repo, '.sandwright'), { recursive: true });
    await writeFile(join(repo, '.sandwright', '.env'), 'MOONSHOT_API_KEY=project-moonshot\n');
    const machineEnvFile = join(tempDir, 'env');
    await writeFile(machineEnvFile, 'DEEPSEEK_API_KEY=machine-deepseek\n');

    expect(
      readAgentSecrets({
        repos: [repo],
        machine: { envFile: machineEnvFile, host: { ZHIPU_API_KEY: 'host-zhipu' } },
      }),
    ).toEqual(['project-moonshot', 'machine-deepseek', 'host-zhipu']);
  });

  it('reads nothing from an env path it cannot read', async ({ tempDir }) => {
    await mkdir(join(tempDir, 'app', '.sandwright', '.env'), { recursive: true });

    expect(
      readAgentSecrets({
        repos: [join(tempDir, 'app')],
        machine: { envFile: join(tempDir, 'none'), host: {} },
      }),
    ).toEqual([]);
  });
});
