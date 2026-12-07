import { execFileSync, spawnSync } from 'node:child_process';
import { existsSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { it } from '#/test-support';
import { hookSettings } from './hook-settings.ts';

const GIT_ENV = {
  GIT_AUTHOR_NAME: 't',
  GIT_AUTHOR_EMAIL: 't@t',
  GIT_COMMITTER_NAME: 't',
  GIT_COMMITTER_EMAIL: 't@t',
};
const CLAUDE_TIMEOUT_MS = 120_000;

// Calls the real claude, which needs a login and costs tokens: opt in with SANDWRIGHT_CLAUDE_E2E=1.
describe.runIf(process.env.SANDWRIGHT_CLAUDE_E2E === '1')('stop hook under claude', () => {
  it(
    'runs on Stop under claude -p --dangerously-skip-permissions',
    async ({ tempDir }) => {
      const git = (args: readonly string[]) =>
        execFileSync('git', args, { cwd: tempDir, env: { ...process.env, ...GIT_ENV } });
      git(['init', '-q']);
      git(['commit', '-q', '--allow-empty', '-m', 'base']);
      const base = execFileSync('git', ['rev-parse', 'HEAD'], { cwd: tempDir, encoding: 'utf8' });
      writeFileSync(join(tempDir, 'a.txt'), 'changed\n');
      const settings = hookSettings({ checks: ['touch hook-ran'], base: base.trim() });

      spawnSync(
        'claude',
        [
          '-p',
          '--dangerously-skip-permissions',
          '--model',
          'claude-haiku-5-5',
          '--settings',
          JSON.stringify(settings),
          'Reply with ok. Do not use any tools.',
        ],
        { cwd: tempDir, encoding: 'utf8', timeout: CLAUDE_TIMEOUT_MS },
      );

      expect(existsSync(join(tempDir, 'hook-ran'))).toBe(true);
    },
    CLAUDE_TIMEOUT_MS + 10_000,
  );
});
