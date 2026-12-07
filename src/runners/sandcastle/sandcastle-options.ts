import { bwrap } from '@ai-hero/sandcastle/sandboxes/bwrap';
import { seatbelt } from '@ai-hero/sandcastle/sandboxes/seatbelt';
import type { Job, SandboxKind } from '#/shared';
import { SESSION_HOOK_DIR } from '#/session-hook';
import { STOP_HOOK_DIR } from '#/stop-hook';
import { agentHooks } from './agent-hooks.ts';
import { COPY_TIMEOUT_MS, IDLE_TIMEOUT_SECONDS, SETUP_TIMEOUT_MS } from './constants.ts';

export const SANDBOX_PROVIDERS = { seatbelt, bwrap } as const satisfies Record<
  SandboxKind,
  unknown
>;

// Lets code and tests tell they run inside a sandwright run, where the sandbox blocks some host access.
export const SANDBOX_MARKER = 'SANDWRIGHT_SANDBOX';

const setupHook = (setup: readonly string[]) => {
  if (setup.length === 0) {
    return [];
  }
  return [{ command: setup.join(' && '), timeoutMs: SETUP_TIMEOUT_MS }];
};

const readonlyMount = (path: string) => ({ hostPath: path, sandboxPath: path, readonly: true });

export const toSandcastleOptions = (job: Job) => ({
  run: {
    cwd: job.repo,
    promptFile: job.brief,
    promptArgs: job.promptArgs,
    // Sandcastle types the list as mutable; a copy keeps the job readonly.
    copyToWorktree: [...job.copyToWorktree],
    maxIterations: job.maxIterations,
    name: job.name,
    branchStrategy: { type: 'branch' as const, branch: job.branch },
    logging: { type: 'file' as const, path: job.logPath },
    idleTimeoutSeconds: IDLE_TIMEOUT_SECONDS,
    timeouts: { copyToWorktreeMs: COPY_TIMEOUT_MS },
    hooks: {
      sandbox: {
        onSandboxReady: [
          { command: `cp -R '${job.claudeHome}/.' "$HOME/"` },
          ...setupHook(job.setup),
        ],
      },
    },
  },
  agent: {
    extraArgs: job.skillsDir === null ? [] : ['--plugin-dir', job.skillsDir],
    config: {
      permissions: { deny: ['Bash(git push:*)'] },
      hooks: agentHooks(job),
      // Past the limit sandwright hands off to a fresh agent: compacting first would hide it.
      ...(job.contextLimit === undefined ? {} : { autoCompactEnabled: false }),
    },
  },
  mounts: [
    ...(job.skillsDir === null ? [] : [job.skillsDir]),
    job.claudeHome,
    ...job.toolchainMounts,
    SESSION_HOOK_DIR,
    ...(job.checks.length === 0 ? [] : [STOP_HOOK_DIR]),
  ].map(readonlyMount),
});

export const sandboxEnv = ({
  job,
  secrets,
  blanked,
}: {
  job: Job;
  secrets: Readonly<Record<string, string>>;
  blanked: readonly string[];
}) => ({
  ...Object.fromEntries(blanked.map((key) => [key, ''])),
  ...job.env,
  ...secrets,
  [SANDBOX_MARKER]: '1',
});
