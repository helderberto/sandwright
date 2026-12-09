import type { RunSpec } from './types.ts';
import type { ProfileSpec } from './seatbelt-types.ts';

interface PrivateDirs {
  readonly home: string;
  readonly tmp: string;
  readonly bin: string;
}

// A run as profile data. Seatbelt matches real paths, so every root goes through `real`.
export const profileSpecOf = ({
  run,
  box,
  developerDir,
  real,
}: {
  run: RunSpec;
  box: PrivateDirs;
  developerDir: string | null;
  real: (path: string) => string;
}): ProfileSpec => ({
  writable: [box.home, box.tmp, run.worktree, ...run.writable].map(real),
  readOnly: [...run.readOnly, box.bin, ...(developerDir === null ? [] : [developerDir])].map(real),
  protectedPaths: run.protectedPaths.map(real),
  machServices: [],
  network: { kind: 'open' },
});
