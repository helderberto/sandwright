import { join } from 'node:path';
import { hasLimits, scopeCommand, scopeEnv, scopeUnit } from './scope-args.ts';
import type { Limits } from './types.ts';
import { BWRAP_BIN, SYSTEMD_RUN_BIN } from './vm-constants.ts';

export interface VmLaunch {
  readonly argv: readonly string[];
  readonly env: Readonly<Record<string, string>>;
  // A file the scope's wrapper creates when the kernel's OOM killer hit the run.
  readonly oomMarker: string | null;
}

// What the VM executes for one run: Bubblewrap, inside a systemd scope when a limit is set, as on a
// Linux host. The VM's manager enforces the limits, so they hold per run, not per VM.
export const vmLaunch = ({
  boxId,
  runId,
  dir,
  limits,
  args,
  env,
  uid,
}: {
  boxId: string;
  runId: string;
  dir: string;
  limits: Limits;
  args: readonly string[];
  env: Readonly<Record<string, string>>;
  uid: number;
}): VmLaunch => {
  if (!hasLimits(limits)) {
    return { argv: [BWRAP_BIN, ...args], env, oomMarker: null };
  }
  const oomMarker = join(dir, `oom-${runId}`);
  return {
    argv: [
      SYSTEMD_RUN_BIN,
      ...scopeCommand({
        unit: scopeUnit({ boxId, runId }),
        limits,
        bin: BWRAP_BIN,
        args,
        oomMarker,
      }),
    ],
    env: scopeEnv({ env, host: {}, uid }),
    oomMarker,
  };
};
