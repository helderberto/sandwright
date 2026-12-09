import type { RunSpec } from './types.ts';
import type { NetworkRule, ProfileSpec } from './seatbelt-types.ts';

interface PrivateDirs {
  readonly home: string;
  readonly tmp: string;
  readonly bin: string;
}

const networkRuleOf = ({
  network,
  proxyPort,
}: {
  network: RunSpec['network'];
  proxyPort: number | null;
}): NetworkRule => {
  if (network.mode === 'open') {
    return { kind: 'open' };
  }
  if (proxyPort === null) {
    throw new Error('A locked run needs a proxy port');
  }
  return { kind: 'loopback', port: proxyPort };
};

// A run as profile data. Seatbelt matches real paths, so every root goes through `real`.
export const profileSpecOf = ({
  run,
  box,
  developerDir,
  real,
  proxyPort,
}: {
  run: RunSpec;
  box: PrivateDirs;
  developerDir: string | null;
  real: (path: string) => string;
  // The loopback port of the run's proxy. Null while the network is open.
  proxyPort: number | null;
}): ProfileSpec => ({
  writable: [box.home, box.tmp, run.worktree, ...run.writable].map(real),
  writableFiles: (run.writableFiles ?? []).map(real),
  readOnly: [...run.readOnly, box.bin, ...(developerDir === null ? [] : [developerDir])].map(real),
  protectedPaths: run.protectedPaths.map(real),
  machServices: [],
  network: networkRuleOf({ network: run.network, proxyPort }),
});
