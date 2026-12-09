import { homedir, release } from 'node:os';
import { openHub } from './network-hub.ts';
import type { HostEvent } from './proxy/index.ts';
import { assertMounts } from './assert-mounts.ts';
import { makePrivateDirs } from './private-dirs.ts';
import { sandboxEnv } from './sandbox-env.ts';
import { spawnJailed } from './spawn-jailed.ts';
import type { Box } from './types.ts';
import { buildProfile } from './seatbelt-profile.ts';
import { SANDBOX_EXEC } from './seatbelt-constants.ts';
import { developerDirOf } from './developer-dir.ts';
import { ensureSeatbelt } from './seatbelt-probe.ts';
import { profileSpecOf } from './seatbelt-spec.ts';
import { quirksEnv } from './seatbelt-env.ts';
import { realPath } from './real-path.ts';
import { seatbeltArgs } from './seatbelt-args.ts';
import { writeShims } from './shims.ts';
import { startWatchdog } from './watchdog.ts';

// The Box on Seatbelt: sandbox-exec over a generated profile, in its own process group.
// Locked commands reach only the run's proxy, on one host loopback port the profile allows.
export const openSeatbeltBox = async ({
  onHost,
}: { onHost?: (event: HostEvent) => void } = {}): Promise<Box> => {
  await ensureSeatbelt(release());
  const developerDir = await developerDirOf();
  const dirs = makePrivateDirs();
  writeShims(dirs.bin);
  const hub = openHub({ dirs, onHost, loopback: true });
  const running = new Set<() => void>();
  return {
    home: dirs.home,
    tmp: dirs.tmp,
    bin: dirs.bin,
    network: hub.report,
    run: async (spec, options = {}) => {
      assertMounts({ paths: spec.readOnly, home: homedir() });
      const endpoint = spec.network.mode === 'open' ? null : await hub.endpointFor(spec.network);
      const proxyPort = endpoint !== null && 'port' in endpoint ? endpoint.port : null;
      const profile = buildProfile(
        profileSpecOf({ run: spec, box: dirs, developerDir, real: realPath, proxyPort }),
      );
      const env = sandboxEnv({
        env: spec.env,
        box: dirs,
        pathDirs: spec.pathDirs,
        locked: proxyPort !== null,
        ...(proxyPort === null ? {} : { proxyPort }),
        platform: quirksEnv({ developerDir, tmp: dirs.tmp }),
      });
      const { done, kill, pid } = spawnJailed({
        bin: SANDBOX_EXEC,
        args: seatbeltArgs({ profile, argv: spec.argv }),
        env,
        cwd: spec.worktree,
        stdin: spec.stdin,
        options,
        watcherFd: false,
      });
      const stopWatchdog = startWatchdog(pid);
      running.add(kill);
      try {
        return await done;
      } finally {
        stopWatchdog();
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
