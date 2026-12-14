import type { NetworkMode, NetworkReport } from './proxy/index.ts';

// CPU and memory caps per command. Linux enforces both in a cgroup scope.
// macOS has no cgroups: a CPU quota only lowers priority, and memory is not enforced.
export interface Limits {
  // Percent of one core: 200 is two cores.
  readonly cpuQuota?: number;
  readonly memoryMb?: number;
}

// A command reaches only what the proxy allows: the hosts listed, or every public host when
// observing. Host loopback and private ranges are never reachable, but for the ports listed.
export interface Network {
  readonly mode: NetworkMode;
  readonly allow: readonly string[];
  // Host loopback ports the command may also reach, at the same number on its own loopback.
  // Each is a door out of the walls: the service behind it is reachable. Nothing else on loopback is.
  readonly hostPorts?: readonly number[];
  // Mach services the command may register or look up on macOS, besides the fixed list.
  // IOKit user-client classes the command may open on macOS.
  readonly iokit?: readonly string[];
  readonly mach?: { readonly register: readonly string[]; readonly lookup: readonly string[] };
}

// Everything one command needs to run jailed, as plain data.
export interface RunSpec {
  // The one place the command may write, beside `writable`.
  readonly worktree: string;
  // The command's whole environment, besides the fixed HOME, TMPDIR and PATH.
  readonly env: Readonly<Record<string, string>>;
  readonly network: Network;
  readonly limits: Limits;
  readonly argv: readonly string[];
  readonly stdin?: string;
  // Host folders the command reads but never writes, such as a toolchain.
  readonly readOnly: readonly string[];
  // Further paths the command may write, such as a repo's object store.
  readonly writable: readonly string[];
  // Single files the command may write, and the `.lock` beside each: a git branch's ref. Their
  // siblings in the same folder stay out of reach.
  readonly writableFiles?: readonly string[];
  // Paths inside a writable one that stay read-only, such as git control files.
  readonly protectedPaths: readonly string[];
  // Folders put on PATH after the run's own bin. Each lies in a read-only path.
  readonly pathDirs: readonly string[];
}

export interface RunResult {
  readonly exitCode: number;
  readonly stdout: string;
  readonly stderr: string;
  // Why the sandbox ended it, when its own limit did. Absent for an ordinary exit.
  readonly reason?: 'memory';
}

export interface RunOptions {
  readonly signal?: AbortSignal;
  // Gets each stdout line as it arrives.
  readonly onLine?: (line: string) => void;
  readonly timeoutMs?: number;
}

// Private folders one session owns, apart from the host's.
export interface Box {
  // Stable for the box's life. A Linux run's cgroup scope is named after it.
  readonly id: string;
  readonly home: string;
  readonly tmp: string;
  readonly bin: string;
  // The hosts the locked commands reached and were refused so far.
  readonly network: () => NetworkReport;
  readonly run: (spec: RunSpec, options?: RunOptions) => Promise<RunResult>;
  // Stops every command still running, then removes the folders, synchronously.
  readonly close: () => void;
}

export interface SystemLayout {
  // Folders under the root to bind read-only, such as /usr.
  readonly dirs: readonly string[];
  // The parts of /etc to bind read-only, one by one. The rest of /etc stays out.
  readonly etc: readonly string[];
  // Root entries that are symlinks on merged-/usr distros, with their targets.
  readonly links: readonly { readonly path: string; readonly target: string }[];
  // Where /etc/resolv.conf resolves, when that lies outside /etc. Null otherwise.
  readonly resolvConfTarget: string | null;
}
