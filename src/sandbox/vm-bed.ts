import { mkdir, mkdtemp, realpath, rm } from 'node:fs/promises';
import { join } from 'node:path';
import { VM_ROOT } from './vm-constants.ts';
import { hostExec } from './vm-host-exec.ts';
import { probeVm } from './probe-vm.ts';
import type { RunSpec } from './types.ts';

// Whether this machine can run VM-mode tests: limactl, a running VM with Bubblewrap and node.
// CI has no Lima on its macOS runners, so those tests skip there.
export const vmAvailable = async (): Promise<boolean> =>
  process.platform === 'darwin' && (await probeVm({ exec: hostExec })).ok;

const TESTS_DIR = join(VM_ROOT, 'tests');

// A folder the VM mounts for writing, for a test's worktree. Removed by the caller.
export const vmTempDir = async (): Promise<string> => {
  await mkdir(TESTS_DIR, { recursive: true });
  return realpath(await mkdtemp(join(TESTS_DIR, 'run-')));
};

export const removeVmTempDir = (dir: string) => rm(dir, { recursive: true, force: true });

// The smallest locked spec: the folder writable, nothing else mounted, no host reachable.
export const vmSpec = ({
  worktree,
  argv,
  ...rest
}: { worktree: string; argv: readonly string[] } & Partial<RunSpec>): RunSpec => ({
  worktree,
  env: {},
  network: { mode: 'enforce', allow: [] },
  limits: {},
  readOnly: [],
  writable: [worktree],
  protectedPaths: [],
  pathDirs: [],
  argv,
  ...rest,
});
