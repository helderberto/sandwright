import { systemArgs } from './system-args.ts';
import type { RunSpec, SystemLayout } from './types.ts';
import { writeArgs } from './write-args.ts';

// Fd 3 is held open by the host. Once it closes the host is gone, so everything in the sandbox dies.
const WATCHER = '(cat <&3 >/dev/null; kill -KILL -1) & exec "$@"';

const bind = (flag: string, path: string) => [flag, path, path];

interface Box {
  readonly home: string;
  readonly tmp: string;
  readonly bin: string;
}

// The whole bwrap argument list: a pure function of the spec and the host's layout.
// The env stays out of it: argv shows in the host's process list, so bwrap inherits the env instead.
export const buildArgs = ({
  spec,
  layout,
  box,
}: {
  spec: RunSpec;
  layout: SystemLayout;
  box: Box;
}): readonly string[] => [
  '--unshare-all',
  // The network stays shared until the allowlist (#248) can replace it.
  '--share-net',
  '--die-with-parent',
  '--new-session',
  ...systemArgs(layout),
  '--proc',
  '/proc',
  '--dev',
  '/dev',
  '--tmpfs',
  '/tmp',
  ...spec.readOnly.flatMap((path) => bind('--ro-bind', path)),
  ...bind('--bind', box.home),
  ...bind('--bind', box.tmp),
  ...bind('--ro-bind', box.bin),
  ...writeArgs(spec),
  '--chdir',
  spec.worktree,
  '--',
  'sh',
  '-c',
  WATCHER,
  'sandbox',
  ...spec.argv,
];
