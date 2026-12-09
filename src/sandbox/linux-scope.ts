import { execFile } from 'node:child_process';
import { randomUUID } from 'node:crypto';
import { existsSync } from 'node:fs';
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
}

// The launcher inside a per-command scope. Limits that can't be enforced refuse the run: they
// never fail open. With no limits set, the jailed launcher runs as is.
export const launchOf = async ({
  boxId,
  limits,
  bin,
  args,
  env,
}: {
  boxId: string;
  limits: Limits;
  bin: string;
  args: readonly string[];
  env: Readonly<Record<string, string>>;
}): Promise<Launch> => {
  if (!hasLimits(limits)) {
    return { bin, args, env, unit: null };
  }
  if (!(await managerRuns())) {
    throw new Error(NO_MANAGER);
  }
  const unit = scopeUnit({ boxId, runId: randomUUID().slice(0, 8) });
  return {
    bin: findOnPath({ bin: 'systemd-run', path: process.env.PATH ?? '', exists: existsSync }),
    args: scopeCommand({ unit, limits, bin, args }),
    env: scopeEnv({ env, host: process.env, uid: process.getuid?.() ?? 0 }),
    unit,
  };
};

// A failed scope stays loaded, so its Result survives the exit. Read it, then clear it.
export const withScopeReason = async ({
  result,
  launch,
  limits,
}: {
  result: RunResult;
  launch: Launch;
  limits: Limits;
}): Promise<RunResult> => {
  if (launch.unit === null || result.exitCode === 0) {
    return result;
  }
  const shown = await run(
    'systemctl',
    ['--user', 'show', launch.unit, '--property=Result', '--value'],
    { env: toolEnv() },
  ).catch(() => ({ stdout: '' }));
  await run('systemctl', ['--user', 'reset-failed', launch.unit], { env: toolEnv() }).catch(
    () => undefined,
  );
  return withReason({ result, scope: shown.stdout.trim(), memoryMb: limits.memoryMb });
};
