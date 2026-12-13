import { randomUUID } from 'node:crypto';
import { existsSync, mkdirSync } from 'node:fs';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { homedir } from 'node:os';
import { basename, join } from 'node:path';
import { assertMounts } from './assert-mounts.ts';
import { nestedGit, type NestedGit } from './nested-git.ts';
import { buildArgs } from './build-args.ts';
import { openHub, type ObservedHost } from './network-hub.ts';
import { makePrivateDirs } from './private-dirs.ts';
import { sandboxEnv } from './sandbox-env.ts';
import { withReason } from './scope-result.ts';
import { spawnJailed } from './spawn-jailed.ts';
import { stageFiles } from './stage-files.ts';
import type { Box, RunSpec } from './types.ts';
import { SETUP_DOC, VM_BOX_DIR } from './vm-constants.ts';
import { forwardsOf } from './vm-guest-paths.ts';
import { hostEnv, hostExec } from './vm-host-exec.ts';
import { startHeartbeat } from './vm-heartbeat.ts';
import { vmLaunch } from './vm-launch.ts';
import { isMounted, splitMounted } from './vm-mounts.ts';
import { probeVm } from './probe-vm.ts';
import { remoteScript } from './vm-remote-script.ts';
import { sshArgs } from './vm-ssh-args.ts';

const NO_SCOPE =
  'the VM has no systemd user manager that takes a scope, so cpuQuota and memoryMax cannot be enforced and the run is refused. Fix: loginctl enable-linger inside the VM, or unset cpuQuota and memoryMax';

// What a run writes must live in a folder the VM mounts for writing, or the jail can't bind it.
const assertWritable = ({
  spec,
  mounts,
}: {
  spec: RunSpec;
  mounts: Parameters<typeof isMounted>[0]['mounts'];
}) => {
  const paths = [spec.worktree, ...spec.writable, ...(spec.writableFiles ?? [])];
  const outside = paths.find((path) => !isMounted({ path, mounts, writable: true }));
  if (outside !== undefined) {
    throw new Error(
      `${outside} is not inside a folder the VM "sandwright" mounts for writing. Fix: mount the folder that holds your repos in the VM, see ${SETUP_DOC}`,
    );
  }
};

// The box of the VM mode: the Bubblewrap jail of a Linux host, run inside a Lima VM. The box's
// private folders sit in a folder the VM mounts at the same path, so the jail binds them as it
// does on Linux. Only the proxy and host-port sockets cross over, each through its own ssh forward.
export const openVmBox = async ({
  onHost,
}: { onHost?: (event: ObservedHost) => void } = {}): Promise<Box> => {
  const probe = await probeVm({ exec: hostExec, start: true });
  if (!probe.ok) {
    throw new Error(`${probe.detail}. Fix: ${probe.fix}`);
  }
  mkdirSync(VM_BOX_DIR, { recursive: true });
  const dirs = makePrivateDirs(VM_BOX_DIR);
  const hub = openHub({ dirs, onHost });
  const running = new Set<() => void>();
  const nestedGitCache = new Map<string, readonly NestedGit[]>();
  const id = basename(dirs.root).replace('sandwright-box-', '');
  return {
    id,
    home: dirs.home,
    tmp: dirs.tmp,
    bin: dirs.bin,
    network: hub.report,
    run: async (spec, options = {}) => {
      assertMounts({ paths: spec.readOnly, home: homedir() });
      assertWritable({ spec, mounts: probe.mounts });
      if (
        (spec.limits.cpuQuota !== undefined || spec.limits.memoryMb !== undefined) &&
        !probe.facts.scope
      ) {
        throw new Error(NO_SCOPE);
      }
      const runId = randomUUID().slice(0, 8);
      const endpoint = await hub.endpointFor(spec.network);
      const proxy = endpoint !== null && 'socket' in endpoint ? endpoint.socket : null;
      const hostSockets = await hub.hostSocketsFor(spec.network);
      const guest = forwardsOf({ boxId: id, runId, proxy, hostSockets });
      const { binds, finish } = await stageFiles({
        files: spec.writableFiles ?? [],
        root: await mkdtemp(join(dirs.root, 'stage-')),
      });
      const script = join(dirs.root, `run-${runId}.sh`);
      const beatFile = join(dirs.root, `beat-${runId}`);
      const heartbeat = startHeartbeat(beatFile);
      try {
        const readOnly = splitMounted({ paths: spec.readOnly, mounts: probe.mounts }).kept;
        const args = buildArgs({
          spec: { ...spec, readOnly },
          masked: nestedGit({ roots: readOnly, cache: nestedGitCache }),
          layout: probe.facts.layout,
          box: dirs,
          socket: guest.proxy,
          staged: binds,
          hostSockets: guest.hostSockets,
        });
        const launch = vmLaunch({
          boxId: id,
          runId,
          dir: dirs.root,
          limits: spec.limits,
          args,
          env: sandboxEnv({ env: spec.env, box: dirs, pathDirs: spec.pathDirs, locked: true }),
          uid: process.getuid?.() ?? 0,
        });
        await writeFile(
          script,
          remoteScript({ env: launch.env, argv: launch.argv, beat: beatFile }),
          { mode: 0o600 },
        );
        const { done, kill } = spawnJailed({
          bin: 'ssh',
          args: sshArgs({
            config: probe.sshConfig,
            alias: probe.alias,
            forwards: guest.forwards,
            script,
          }),
          env: hostEnv(),
          stdin: spec.stdin,
          options,
          watcherFd: false,
        });
        running.add(kill);
        try {
          const result = await done;
          const oomKilled = launch.oomMarker !== null && existsSync(launch.oomMarker);
          if (launch.oomMarker !== null) {
            await rm(launch.oomMarker, { force: true });
          }
          return launch.oomMarker === null
            ? result
            : withReason({ result, oomKilled, memoryMb: spec.limits.memoryMb });
        } finally {
          running.delete(kill);
        }
      } finally {
        heartbeat.stop();
        await rm(script, { force: true });
        await finish();
      }
    },
    close: () => {
      running.forEach((kill) => kill());
      hub.close();
      dirs.remove();
    },
  };
};
