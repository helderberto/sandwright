import { homedir } from 'node:os';
import { mkdtemp } from 'node:fs/promises';
import { basename, join } from 'node:path';
import { assertMounts } from './assert-mounts.ts';
import { buildArgs } from './build-args.ts';
import { ensureBwrap } from './ensure-bwrap.ts';
import { openHub, type ObservedHost } from './network-hub.ts';
import { nestedGit, type NestedGit } from './nested-git.ts';
import { makePrivateDirs } from './private-dirs.ts';
import { sandboxEnv } from './sandbox-env.ts';
import { backendFor } from './backend-for.ts';
import { bwrapPath } from './bwrap-path.ts';
import { openSeatbeltBox } from './open-seatbelt-box.ts';
import { openVmBox } from './open-vm-box.ts';
import { launchOf, withScopeReason } from './linux-scope.ts';
import { stageFiles } from './stage-files.ts';
import { spawnJailed } from './spawn-jailed.ts';
import { probeSystem } from './system-layout.ts';
import type { Box } from './types.ts';

// A session's private home, tmp and bin, and a way to run commands jailed over them.
// Seatbelt on macOS, Bubblewrap elsewhere.
// onHost hears each host a locked command reaches or is refused, as it happens.
// With `vm` on macOS, the same Bubblewrap jail runs inside a Lima VM, as on a Linux host.
export const openBox = async ({
  onHost,
  vm = false,
}: { onHost?: (event: ObservedHost) => void; vm?: boolean } = {}): Promise<Box> => {
  if (backendFor(process.platform) === 'seatbelt') {
    return vm ? openVmBox({ onHost }) : openSeatbeltBox({ onHost });
  }
  await ensureBwrap();
  const layout = await probeSystem();
  const dirs = makePrivateDirs();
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
      const endpoint = await hub.endpointFor(spec.network);
      const socket = endpoint !== null && 'socket' in endpoint ? endpoint.socket : null;
      const hostSockets = await hub.hostSocketsFor(spec.network);
      const { binds, finish } = await stageFiles({
        files: spec.writableFiles ?? [],
        root: await mkdtemp(join(dirs.root, 'stage-')),
      });
      const args = buildArgs({
        spec,
        layout,
        box: dirs,
        socket,
        staged: binds,
        hostSockets,
        masked: nestedGit({ roots: spec.readOnly, cache: nestedGitCache }),
      });
      const env = sandboxEnv({
        env: spec.env,
        box: dirs,
        pathDirs: spec.pathDirs,
        locked: true,
      });
      const launch = await launchOf({
        boxId: id,
        dir: dirs.root,
        limits: spec.limits,
        bin: bwrapPath(),
        args,
        env,
      });
      const { done, kill } = spawnJailed({
        bin: launch.bin,
        args: launch.args,
        env: launch.env,
        stdin: spec.stdin,
        options,
        watcherFd: true,
      });
      running.add(kill);
      try {
        return await withScopeReason({ result: await done, launch, limits: spec.limits });
      } finally {
        running.delete(kill);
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
