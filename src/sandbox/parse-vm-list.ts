export interface VmMount {
  readonly location: string;
  readonly writable: boolean;
}

export type VmState =
  | { readonly kind: 'missing' }
  | { readonly kind: 'stopped'; readonly status: string }
  | {
      readonly kind: 'running';
      readonly sshConfig: string;
      readonly alias: string;
      readonly mounts: readonly VmMount[];
    };

interface ListedMount {
  readonly location?: unknown;
  readonly mountPoint?: unknown;
  readonly writable?: unknown;
}

interface Listed {
  readonly name?: unknown;
  readonly status?: unknown;
  readonly hostname?: unknown;
  readonly sshConfigFile?: unknown;
  readonly config?: { readonly mounts?: readonly ListedMount[] };
}

const parseLine = (line: string): Listed | null => {
  try {
    const value: unknown = JSON.parse(line);
    return typeof value === 'object' && value !== null ? value : null;
  } catch {
    return null;
  }
};

// What `limactl list --json` printed, one JSON object per line, for the instance of this name.
// A mount counts where it appears in the VM, so only mounts at their own path are kept.
export const parseVmList = ({ stdout, name }: { stdout: string; name: string }): VmState => {
  const found = stdout
    .split('\n')
    .map(parseLine)
    .find((entry) => entry?.name === name);
  if (found === undefined || found === null) {
    return { kind: 'missing' };
  }
  if (found.status !== 'Running' || typeof found.sshConfigFile !== 'string') {
    return { kind: 'stopped', status: String(found.status) };
  }
  return {
    kind: 'running',
    sshConfig: found.sshConfigFile,
    alias: typeof found.hostname === 'string' ? found.hostname : `lima-${name}`,
    mounts: (found.config?.mounts ?? []).flatMap((mount) =>
      typeof mount.location === 'string' && mount.mountPoint === mount.location
        ? [{ location: mount.location, writable: mount.writable === true }]
        : [],
    ),
  };
};
