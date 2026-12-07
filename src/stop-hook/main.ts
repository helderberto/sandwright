import { spawnSync } from 'node:child_process';
import { existsSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { withoutGitVars } from './clean-env.ts';
import { runHook } from './run-hook.ts';
import type { HookConfig, HookInput } from './types.ts';

// Claude Code runs this in the sandbox on Stop and SubagentStop, from the project's folder.
const env = withoutGitVars(process.env);
const MAX_OUTPUT = 64 * 1024 * 1024;

const sh = (command: string) => {
  const result = spawnSync('sh', ['-c', command], { env, encoding: 'utf8', maxBuffer: MAX_OUTPUT });
  return { exitCode: result.status ?? 1, output: `${result.stdout}${result.stderr}` };
};

const lines = (command: string) => sh(command).output.split('\n').filter(Boolean);

const config = JSON.parse(
  Buffer.from(process.argv[2] ?? '', 'base64').toString('utf8'),
) as HookConfig;
const input = JSON.parse(readFileSync(0, 'utf8') || '{}') as HookInput;
const stateFile = sh('git rev-parse --git-path sandwright-stop-hook').output.trim();

const testScript = () => {
  if (!existsSync('package.json')) {
    return undefined;
  }
  const manifest = JSON.parse(readFileSync('package.json', 'utf8')) as {
    scripts?: Record<string, string>;
  };
  return manifest.scripts?.test;
};

const result = runHook({
  input,
  config,
  deps: {
    changedFiles: () =>
      [
        ...lines(`git diff --name-only ${config.base}`),
        ...lines('git ls-files --others --exclude-standard'),
      ].filter((file) => existsSync(file)),
    testScript,
    exec: sh,
    lastFailure: () => (existsSync(stateFile) ? readFileSync(stateFile, 'utf8') : null),
    saveFailure: (key) => {
      if (key === null) {
        rmSync(stateFile, { force: true });
        return;
      }
      writeFileSync(stateFile, key);
    },
  },
});

process.stderr.write(result.stderr);
process.exitCode = result.exitCode;
