import { homedir } from 'node:os';
import { assertMounts } from './assert-mounts.ts';
import { buildArgs } from './build-args.ts';
import { ensureBwrap } from './ensure-bwrap.ts';
import { openHub } from './network-hub.ts';
import { makePrivateDirs } from './private-dirs.ts';
import type { HostEvent } from './proxy/index.ts';
import { sandboxEnv } from './sandbox-env.ts';
import { backendFor } from './backend-for.ts';
import { bwrapPath } from './bwrap-path.ts';
import { openSeatbeltBox } from './open-seatbelt-box.ts';
import { spawnJailed } from './spawn-jailed.ts';
import { probeSystem } from './system-layout.ts';
import type { Box } from './types.ts';

// A session's private home, tmp and bin, and a way to run commands jailed over them.
// Seatbelt on macOS, Bubblewrap elsewhere.
// onHost hears each host a locked command reaches or is refused, as it happens.
export const openBox = async ({
  onHost,
}: { onHost?: (event: HostEvent) => void } = {}): Promise<Box> => {
  if (backendFor(process.platform) === 'seatbelt') {
    return openSeatbeltBox({ onHost });
  }
  await ensureBwrap();
  const layout = await probeSystem();
  const dirs = makePrivateDirs();
  const hub = openHub({ dirs, onHost });
  const running = new Set<() => void>();
  return {
    home: dirs.home,
    tmp: dirs.tmp,
    bin: dirs.bin,
    network: hub.report,
    run: async (spec, options = {}) => {
      assertMounts({ paths: spec.readOnly, home: homedir() });
      const endpoint = spec.network.mode === 'open' ? null : await hub.endpointFor(spec.network);
      const socket = endpoint !== null && 'socket' in endpoint ? endpoint.socket : null;
      const args = buildArgs({ spec, layout, box: dirs, socket });
      const env = sandboxEnv({
        env: spec.env,
        box: dirs,
        pathDirs: spec.pathDirs,
        locked: socket !== null,
      });
      const { done, kill } = spawnJailed({
        bin: bwrapPath(),
        args,
        env,
        stdin: spec.stdin,
        options,
        watcherFd: true,
      });
      running.add(kill);
      try {
        return await done;
      } finally {
        running.delete(kill);
      }
    },
    close: () => {
      running.forEach((kill) => kill());
      hub.close();
      dirs.remove();
    },
  };
};
