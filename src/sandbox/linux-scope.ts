import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
import { rm } from 'node:fs/promises';
import { join } from 'node:path';
import { userInfo } from 'node:os';
import { promisify } from 'node:util';
import { findOnPath } from './bwrap-path.ts';
import { hasLimits, scopeCommand, scopeEnv, scopeUnit } from './scope-args.ts';
import { withReason } from './scope-result.ts';
import type { Limits, RunResult } from './types.ts';

const run = promisify(execFile);

export const SCOPE_PROBE_ARGS = ['--user', '--scope', '--quiet', '--', 'true'] as const;

const NO_MANAGER = `the user's systemd manager is not running, so cpuQuota and memoryMax can't be enforced and the run is refused. Fix: loginctl enable-linger ${userInfo().username}, log in again, then run sandwright doctor. Or unset cpuQuota and memoryMax`;

const hostEnv = () => scopeEnv({ env: {}, host: process.env, uid: process.getuid?.() ?? 0 });

// The probe and systemctl run on the host, so they get its PATH. The jail's command never does.
const toolEnv = () => ({ ...hostEnv(), PATH: process.env.PATH ?? '' });

const probed = new Map<'once', Promise<boolean>>();

const managerRuns = (): Promise<boolean> => {
  const pending =
    probed.get('once') ??
    run('systemd-run', [...SCOPE_PROBE_ARGS], { env: toolEnv() }).then(
      () => true,
      () => false,
    );
  probed.set('once', pending);
  return pending;
};

export interface Launch {
  readonly bin: string;
  readonly args: readonly string[];
  readonly env: Readonly<Record<string, string>>;
  // The scope's unit, or null when the command runs without limits.
  readonly unit: string | null;
  // A file the scope's wrapper creates when the kernel's OOM killer hit the run.
  readonly oomMarker: string | null;
}

// The launcher inside a per-command scope. Limits that can't be enforced refuse the run: they
// never fail open. With no limits set, the jailed launcher runs as is.
export const launchOf = async ({
  boxId,
  dir,
  limits,
  bin,
  args,
  env,
}: {
  boxId: string;
  dir: string;
  limits: Limits;
  bin: string;
  args: readonly string[];
  env: Readonly<Record<string, string>>;
}): Promise<Launch> => {
  if (!hasLimits(limits)) {
    return { bin, args, env, unit: null, oomMarker: null };
  }
  if (!(await managerRuns())) {
    throw new Error(NO_MANAGER);
  }
  const runId = randomUUID().slice(0, 8);
  const unit = scopeUnit({ boxId, runId });
  const oomMarker = join(dir, `oom-${runId}`);
  return {
    bin: findOnPath({ bin: 'systemd-run', path: process.env.PATH ?? '', exists: existsSync }),
    args: scopeCommand({ unit, limits, bin, args, oomMarker }),
    env: scopeEnv({ env, host: process.env, uid: process.getuid?.() ?? 0 }),
    unit,
    oomMarker,
  };
};

// systemd's own Result misses an OOM kill that empties the cgroup first, so read the wrapper's marker.
export const withScopeReason = async ({
  result,
  launch,
  limits,
}: {
  result: RunResult;
  launch: Launch;
  limits: Limits;
}): Promise<RunResult> => {
  if (launch.oomMarker === null) {
    return result;
  }
  const oomKilled = existsSync(launch.oomMarker);
  await rm(launch.oomMarker, { force: true });
  return withReason({ result, oomKilled, memoryMb: limits.memoryMb });
};
