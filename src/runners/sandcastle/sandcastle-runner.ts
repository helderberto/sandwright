import { claudeCode, run } from '@ai-hero/sandcastle';
import { bwrap } from '@ai-hero/sandcastle/sandboxes/bwrap';
import { seatbelt } from '@ai-hero/sandcastle/sandboxes/seatbelt';
import type { Job, Runner, SandboxKind } from '#/shared';
import { repoEnvKeys } from './repo-env-keys.ts';

export const SANDBOX_PROVIDERS = { seatbelt, bwrap } as const satisfies Record<
  SandboxKind,
  unknown
>;

const SETUP_TIMEOUT_MS = 10 * 60 * 1000;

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
    config: { permissions: { deny: ['Bash(git push:*)'] } },
  },
  mounts: [
    ...(job.skillsDir === null ? [] : [job.skillsDir]),
    job.claudeHome,
    ...job.toolchainMounts,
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
}) => ({ ...Object.fromEntries(blanked.map((key) => [key, ''])), ...job.env, ...secrets });

export const createSandcastleRunner =
  (secrets: Readonly<Record<string, string>>): Runner =>
  async (job, signal) => {
    const options = toSandcastleOptions(job);
    const result = await run({
      ...options.run,
      agent: claudeCode(job.model, options.agent),
      sandbox: SANDBOX_PROVIDERS[job.sandbox]({
        env: sandboxEnv({ job, secrets, blanked: repoEnvKeys(job.repo) }),
        mounts: options.mounts,
      }),
      signal,
    });
    return { commits: result.commits.length, completed: result.completionSignal !== undefined };
  };
