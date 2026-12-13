import type { NestedGit } from './nested-git.ts';
import { BRIDGE_FILE, BRIDGE_PORT } from './proxy/index.ts';
import type { StagedFolder } from './stage-files.ts';
import { systemArgs } from './system-args.ts';
import type { RunSpec, SystemLayout } from './types.ts';
import { writeArgs } from './write-args.ts';

// Fd 3 is held open by the host. Once it closes the host is gone, so everything in the sandbox dies.
const WATCHER = '(cat <&3 >/dev/null; kill -KILL -1) & exec "$@"';

// Where the bridge says it listens. /tmp is the sandbox's own tmpfs.
const BRIDGE_READY = '/tmp/.sandwright-net-ready';
const READY_TRIES = 50;

const bind = (flag: string, path: string) => [flag, path, path];

// Hides a .git inside a read-only mount: a folder under an empty tmpfs that is then remounted
// read-only, so nothing can fill it, and a file under an empty file.
const mask = ({ path, directory }: NestedGit) =>
  directory ? ['--tmpfs', path, '--remount-ro', path] : ['--ro-bind', '/dev/null', path];

// A host port and the unix socket that forwards to it.
export interface HostSocket {
  readonly port: number;
  readonly socket: string;
}

interface Box {
  readonly home: string;
  readonly tmp: string;
  readonly bin: string;
}

// A locked sandbox has no network of its own. A bridge on its loopback leads to the proxy's socket.
// Without node the bridge can't start, and every connection then fails at once.
// A listed host port gets a bridge of its own, on the same port number, to the socket of its forwarder.
const lockedWatcher = ({
  bin,
  socket,
  hostSockets,
}: {
  bin: string;
  socket: string;
  hostSockets: readonly HostSocket[];
}) => {
  const bridges = [
    { port: BRIDGE_PORT, socket, ready: BRIDGE_READY },
    ...hostSockets.map((host) => ({ ...host, ready: `${BRIDGE_READY}-${host.port}` })),
  ];
  const start = bridges
    .map((b) => `node '${bin}/${BRIDGE_FILE}' ${b.port} '${b.socket}' ${b.ready} &`)
    .join(' ');
  const ready = bridges.map((b) => `[ -e ${b.ready} ]`).join(' && ');
  return `(cat <&3 >/dev/null; kill -KILL -1) & if command -v node >/dev/null; then ${start} i=0; while ! { ${ready}; } && [ $i -lt ${READY_TRIES} ]; do sleep 0.1; i=$((i+1)); done; fi; exec "$@"`;
};

// The whole bwrap argument list: a pure function of the spec and the host's layout.
// The env stays out of it: argv shows in the host's process list, so bwrap inherits the env instead.
// A locked spec comes with the socket of its proxy. An open one has none.
export const buildArgs = ({
  spec,
  layout,
  box,
  socket,
  staged = [],
  hostSockets = [],
  masked = [],
}: {
  spec: RunSpec;
  layout: SystemLayout;
  box: Box;
  socket: string | null;
  staged?: readonly StagedFolder[];
  hostSockets?: readonly HostSocket[];
  // The .git folders and files inside the read-only mounts, kept out of sight.
  masked?: readonly NestedGit[];
}): readonly string[] => [
  '--unshare-all',
  ...(socket === null ? ['--share-net'] : []),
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
  ...(socket === null ? [] : bind('--ro-bind', socket)),
  ...hostSockets.flatMap((host) => bind('--ro-bind', host.socket)),
  ...writeArgs(spec),
  ...staged.flatMap(({ dir, parent }) => ['--bind', dir, parent]),
  // Last, after every bind: a later bind over a masked path would win in bwrap.
  ...masked.flatMap(mask),
  '--chdir',
  spec.worktree,
  '--',
  'sh',
  '-c',
  socket === null ? WATCHER : lockedWatcher({ bin: box.bin, socket, hostSockets }),
  'sandbox',
  ...spec.argv,
];
