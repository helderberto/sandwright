import { bwrap } from '@ai-hero/sandcastle/sandboxes/bwrap';
import { seatbelt } from '@ai-hero/sandcastle/sandboxes/seatbelt';
import { loginHomeOf } from '#/host-setup';
import { AGENT, type Job, type SandboxKind } from '#/shared';
import { SESSION_HOOK_DIR } from '#/session-hook';
import { STOP_HOOK_DIR } from '#/stop-hook';
import { agentSettings } from './agent-settings.ts';
import { COPY_TIMEOUT_MS, IDLE_TIMEOUT_SECONDS, SETUP_TIMEOUT_MS } from './constants.ts';

export const SANDBOX_PROVIDERS = { seatbelt, bwrap } as const satisfies Partial<
  Record<SandboxKind, unknown>
>;

// The sandwright kind never reaches Sandcastle: the runners' choice sends it to its own sandbox.
export const providerOf = (kind: SandboxKind) => {
  if (kind === 'sandwright') {
    throw new Error('The sandwright sandbox is not a Sandcastle provider');
  }
  return SANDBOX_PROVIDERS[kind];
};

// Lets code and tests tell they run inside a sandwright run, where the sandbox blocks some host access.
export const SANDBOX_MARKER = 'SANDWRIGHT_SANDBOX';

const setupHook = (setup: readonly string[]) => {
  if (setup.length === 0) {
    return [];
  }
  return [{ command: setup.join(' && '), timeoutMs: SETUP_TIMEOUT_MS }];
};

const isClaude = (job: Job) => job.agent === AGENT.claudeCode;

// The staged home and the skills are Claude Code's: another agent reads the repo's AGENTS.md.
const claudeHomeHook = (job: Job) =>
  isClaude(job) ? [{ command: `cp -R '${job.claudeHome}/.' "$HOME/"` }] : [];

// Whatever login files the agent's own login left, staged apart from the real home.
const loginHomeHook = (job: Job) => ({
  command: `cp -R '${loginHomeOf(job.claudeHome)}/.' "$HOME/"`,
});

const claudeMounts = (job: Job) => {
  if (!isClaude(job)) {
    return [];
  }
  return [...(job.skillsDir === null ? [] : [job.skillsDir]), job.claudeHome];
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
        onSandboxReady: [...claudeHomeHook(job), loginHomeHook(job), ...setupHook(job.setup)],
      },
    },
  },
  agent: agentSettings(job),
  mounts: [
    ...claudeMounts(job),
    loginHomeOf(job.claudeHome),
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
