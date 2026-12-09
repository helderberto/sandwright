import { homedir } from 'node:os';
import { basename } from 'node:path';
import { assertMounts } from './assert-mounts.ts';
import { buildArgs } from './build-args.ts';
import { ensureBwrap } from './ensure-bwrap.ts';
import { makePrivateDirs } from './private-dirs.ts';
import { sandboxEnv } from './sandbox-env.ts';
import { backendFor } from './backend-for.ts';
import { bwrapPath } from './bwrap-path.ts';
import { openSeatbeltBox } from './open-seatbelt-box.ts';
import { launchOf, withScopeReason } from './linux-scope.ts';
import { spawnJailed } from './spawn-jailed.ts';
import { probeSystem } from './system-layout.ts';
import type { Box } from './types.ts';

// A session's private home, tmp and bin, and a way to run commands jailed over them.
// Seatbelt on macOS, Bubblewrap elsewhere.
export const openBox = async (): Promise<Box> => {
  if (backendFor(process.platform) === 'seatbelt') {
    return openSeatbeltBox();
  }
  await ensureBwrap();
  const layout = await probeSystem();
  const dirs = makePrivateDirs();
  const running = new Set<() => void>();
  const id = basename(dirs.root).replace('sandwright-box-', '');
  return {
    id,
    home: dirs.home,
    tmp: dirs.tmp,
    bin: dirs.bin,
    run: async (spec, options = {}) => {
      assertMounts({ paths: spec.readOnly, home: homedir() });
      const args = buildArgs({ spec, layout, box: dirs });
      const env = sandboxEnv({ env: spec.env, box: dirs, pathDirs: spec.pathDirs });
      const launch = await launchOf({
        boxId: id,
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
      }
    },
    close: () => {
      running.forEach((kill) => kill());
      dirs.remove();
    },
  };
};
