import { execFileSync } from 'node:child_process';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { claudeCode } from '#/agents';
import { readEnvFile } from '#/config';
import { it } from '#/test-support';
import { bedIn } from './sandbox-bed.ts';
import { sandwrightSandbox } from './sandwright-sandbox.ts';

// The login a run gets: the token the machine env file or the host env holds, passed as a secret.
const MACHINE_ENV = join(homedir(), '.config', 'sandwright', 'env');

const credentials = () => {
  const found = claudeCode.loginKeys
    .map((key) => [key, process.env[key] ?? readEnvFile(MACHINE_ENV)[key]] as const)
    .filter(([, value]) => Boolean(value));
  return Object.fromEntries(found) as Record<string, string>;
};

const hasClaude = () => {
  try {
    execFileSync('which', ['claude'], { stdio: 'ignore' });
    return true;
  } catch {
    return false;
  }
};

const secrets = credentials();

// Skips without a login or a claude binary: it makes one real, billed call.
describe.runIf(
  (process.platform === 'linux' || process.platform === 'darwin') &&
    Object.keys(secrets).length > 0 &&
    hasClaude(),
)('a logged-in agent pass in the sandwright sandbox', () => {
  it('reaches the API and answers', async ({ tempDir }) => {
    const { job: bed } = await bedIn(tempDir);
    const job = { ...bed, model: claudeCode.defaultModel };
    const session = await sandwrightSandbox.create({ job, secrets });
    try {
      const run = await session.run({
        agent: claudeCode,
        settings: { extraArgs: [], config: {} },
        prompt: 'Reply with exactly the word PONG and nothing else.',
        maxIterations: 1,
        signal: new AbortController().signal,
        trackActivity: () => {},
      });

      expect(run.stdout).toContain('PONG');
    } finally {
      await session.close();
    }
  }, 120_000);
});
