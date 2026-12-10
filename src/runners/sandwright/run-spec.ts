import { isAbsolute, join } from 'node:path';
import { loginHomeOf } from '#/host-setup';
import { SESSION_HOOK_DIR } from '#/session-hook';
import { STOP_HOOK_DIR } from '#/stop-hook';
import { AGENT, type Job } from '#/shared';
import type { RunSpec } from '#/sandbox';
import { SANDBOX_MARKER } from './constants.ts';
import type { GitMounts } from './git-mounts.ts';

// The system folders the sandbox already binds.
const SYSTEM_ROOTS = ['/usr', '/bin', '/sbin', '/lib', '/lib32', '/lib64', '/etc'] as const;

const isSystem = (path: string) =>
  SYSTEM_ROOTS.some((root) => path === root || path.startsWith(`${root}/`));

export interface Tools {
  readonly readOnly: readonly string[];
  readonly pathDirs: readonly string[];
  // Names to link into the run's own bin, first on PATH, each to a path the sandbox can read.
  readonly links: readonly { readonly name: string; readonly target: string }[];
}

// The host's PATH folders the agent can still use: the ones the sandbox may mount and doesn't already.
export const pathMounts = ({
  entries,
  refusal,
}: {
  entries: readonly string[];
  refusal: (path: string) => string | null;
}): Omit<Tools, 'links'> => {
  const kept = entries.filter(
    (entry) => isAbsolute(entry) && !isSystem(entry) && refusal(entry) === null,
  );
  return { readOnly: kept, pathDirs: kept };
};

const claudeMounts = (job: Job) =>
  job.agent === AGENT.claudeCode
    ? [...(job.skillsDir === null ? [] : [job.skillsDir]), job.claudeHome]
    : [];

// Go's module cache lives under the box home, so a Makefile or a version manager's shim can't point
// it at a folder setup couldn't write. Read-write mode lets the box delete it on close.
const cacheEnv = (home: string) => ({ GOPATH: join(home, 'go'), GOFLAGS: '-modcacherw' });

// A job as the sandbox module's plain data, short of the command to run.
export const baseSpec = ({
  job,
  secrets,
  worktree,
  git,
  tools,
  identity,
  home,
}: {
  job: Job;
  secrets: Readonly<Record<string, string>>;
  worktree: string;
  git: GitMounts;
  tools: Omit<Tools, 'links'>;
  identity: Readonly<Record<string, string>>;
  // The run's private home, where what setup installs stays for the checks and the agent.
  home: string;
}): Omit<RunSpec, 'argv' | 'stdin' | 'network'> => ({
  worktree,
  env: { ...cacheEnv(home), ...job.env, ...secrets, ...identity, [SANDBOX_MARKER]: '1' },
  limits: {
    ...(job.cpuQuota === undefined ? {} : { cpuQuota: job.cpuQuota }),
    ...(job.memoryMb === undefined ? {} : { memoryMb: job.memoryMb }),
  },
  readOnly: [
    ...git.readOnly,
    ...claudeMounts(job),
    loginHomeOf(job),
    ...job.toolchainMounts,
    ...tools.readOnly,
    SESSION_HOOK_DIR,
    ...(job.checks.length === 0 ? [] : [STOP_HOOK_DIR]),
  ],
  writable: git.writable,
  writableFiles: git.writableFiles,
  protectedPaths: git.protectedPaths,
  pathDirs: tools.pathDirs,
});
