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

interface Box {
  readonly home: string;
  readonly tmp: string;
  readonly bin: string;
}

// A locked sandbox has no network of its own. A bridge on its loopback leads to the proxy's socket.
// Without node the bridge can't start, and every connection then fails at once.
const lockedWatcher = ({ bin, socket }: { bin: string; socket: string }) =>
  `(cat <&3 >/dev/null; kill -KILL -1) & if command -v node >/dev/null; then node '${bin}/${BRIDGE_FILE}' ${BRIDGE_PORT} '${socket}' ${BRIDGE_READY} & i=0; while [ ! -e ${BRIDGE_READY} ] && [ $i -lt ${READY_TRIES} ]; do sleep 0.1; i=$((i+1)); done; fi; exec "$@"`;

// The whole bwrap argument list: a pure function of the spec and the host's layout.
// The env stays out of it: argv shows in the host's process list, so bwrap inherits the env instead.
// A locked spec comes with the socket of its proxy. An open one has none.
export const buildArgs = ({
  spec,
  layout,
  box,
  socket,
  staged = [],
}: {
  spec: RunSpec;
  layout: SystemLayout;
  box: Box;
  socket: string | null;
  staged?: readonly StagedFolder[];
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
  ...(socket === null ? [] : bind('--ro-bind', socket.slice(0, socket.lastIndexOf('/')))),
  ...writeArgs(spec),
  ...staged.flatMap(({ dir, parent }) => ['--bind', dir, parent]),
  '--chdir',
  spec.worktree,
  '--',
  'sh',
  '-c',
  socket === null ? WATCHER : lockedWatcher({ bin: box.bin, socket }),
  'sandbox',
  ...spec.argv,
];
