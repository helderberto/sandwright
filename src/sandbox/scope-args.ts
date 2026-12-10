import type { Limits } from './types.ts';

export const hasLimits = (limits: Limits): boolean =>
  limits.cpuQuota !== undefined || limits.memoryMb !== undefined;

// One unit per command, named after the box so a stuck run's scope can be found and killed.
export const scopeUnit = ({ boxId, runId }: { boxId: string; runId: string }): string =>
  `sandwright-${boxId}-${runId}`;

// systemd drops a scope whose cgroup emptied before it saw the OOM event, with Result=success. So a
// wrapper in the scope reads the cgroup's own kernel count while it still exists, and leaves a marker.
// After an OOM kill systemd stops the scope with SIGTERM: the TERM trap keeps the wrapper alive to read it.
// Once the command ends, TERM is ignored, so sed and grep inherit that and finish reading under load.
export const OOM_WATCH_SCRIPT =
  'trap : TERM; marker=$1; shift; "$@"; code=$?; trap "" TERM; ' +
  'events=/sys/fs/cgroup$(sed -n "s/^0:://p" /proc/self/cgroup)/memory.events; ' +
  'if grep -q "^oom_kill [1-9]" "$events" 2>/dev/null; then : > "$marker"; fi; exit $code';

// The arguments of `systemd-run` around a launcher. The user bus vars stop at env, so the jail never sees them.
// Swap is off, so a run can't dodge MemoryMax by paging.
export const scopeCommand = ({
  unit,
  limits,
  bin,
  args,
  oomMarker,
}: {
  unit: string;
  limits: Limits;
  bin: string;
  args: readonly string[];
  oomMarker: string;
}): readonly string[] => [
  '--user',
  '--scope',
  '--quiet',
  `--unit=${unit}`,
  ...(limits.cpuQuota === undefined ? [] : ['-p', `CPUQuota=${limits.cpuQuota}%`]),
  ...(limits.memoryMb === undefined
    ? []
    : ['-p', `MemoryMax=${limits.memoryMb}M`, '-p', 'MemorySwapMax=0']),
  '--',
  '/usr/bin/env',
  '-u',
  'XDG_RUNTIME_DIR',
  '-u',
  'DBUS_SESSION_BUS_ADDRESS',
  '/bin/sh',
  '-c',
  OOM_WATCH_SCRIPT,
  'sandwright-scope',
  oomMarker,
  bin,
  ...args,
];

// systemd-run needs the user manager's bus, which the sandbox env leaves out.
export const scopeEnv = ({
  env,
  host,
  uid,
}: {
  env: Readonly<Record<string, string>>;
  host: Readonly<Record<string, string | undefined>>;
  uid: number;
}): Readonly<Record<string, string>> => ({
  ...env,
  XDG_RUNTIME_DIR: host.XDG_RUNTIME_DIR ?? `/run/user/${uid}`,
  ...(host.DBUS_SESSION_BUS_ADDRESS === undefined
    ? {}
    : { DBUS_SESSION_BUS_ADDRESS: host.DBUS_SESSION_BUS_ADDRESS }),
});
