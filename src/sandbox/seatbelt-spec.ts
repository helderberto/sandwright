import { dirname } from 'node:path';
import type { RunSpec } from './types.ts';
import type { NetworkRule, ProfileSpec } from './seatbelt-types.ts';

interface PrivateDirs {
  readonly home: string;
  readonly tmp: string;
  readonly bin: string;
}

const networkRuleOf = (proxyPort: number | null): NetworkRule => {
  if (proxyPort === null) {
    throw new Error('A run needs a proxy port');
  }
  return { kind: 'loopback', port: proxyPort };
};

// Full Xcode keeps the frameworks its tools load in `<X>.app/Contents/SharedFrameworks`.
// Full Xcode's tools refuse to run until they read the accepted license here.
const XCODE_LICENSE_RECORD = '/Library/Preferences/com.apple.dt.Xcode.plist';

const developerReads = (developerDir: string | null): readonly string[] => {
  if (developerDir === null) {
    return [];
  }
  return developerDir.endsWith('.app/Contents/Developer')
    ? [developerDir, dirname(developerDir), XCODE_LICENSE_RECORD]
    : [developerDir];
};

// A run as profile data. Seatbelt matches real paths, so every root goes through `real`.
export const profileSpecOf = ({
  run,
  box,
  developerDir,
  real,
  proxyPort,
  masked = [],
}: {
  run: RunSpec;
  box: PrivateDirs;
  developerDir: string | null;
  real: (path: string) => string;
  // The loopback port of the run's proxy.
  proxyPort: number | null;
  // The .git folders and files inside the read-only folders, by real path.
  masked?: readonly string[];
}): ProfileSpec => ({
  writable: [box.home, box.tmp, run.worktree, ...run.writable].map(real),
  writableFiles: (run.writableFiles ?? []).map(real),
  readOnly: [...run.readOnly, box.bin, ...developerReads(developerDir)].map(real),
  protectedPaths: run.protectedPaths.map(real),
  masked: masked.map(real),
  machServices: run.network.mach?.lookup ?? [],
  machRegister: run.network.mach?.register ?? [],
  iokitClasses: run.network.iokit ?? [],
  network: networkRuleOf(proxyPort),
  hostPorts: run.network.hostPorts ?? [],
});
