import { homedir, release } from 'node:os';
import { openHub, type ObservedHost } from './network-hub.ts';
import { basename } from 'node:path';
import { assertMounts } from './assert-mounts.ts';
import { nestedGit, type NestedGit } from './nested-git.ts';
import { makePrivateDirs } from './private-dirs.ts';
import { sandboxEnv } from './sandbox-env.ts';
import { hasLimits } from './scope-args.ts';
import { niceArgs } from './nice-args.ts';
import { warnOnce } from './warn-once.ts';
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

const NO_CGROUPS =
  "macOS has no cgroups: a CPU limit only lowers the run's priority, and a memory limit is not enforced";

// The Box on Seatbelt: sandbox-exec over a generated profile, in its own process group.
// Locked commands reach only the run's proxy, on one host loopback port the profile allows.
export const openSeatbeltBox = async ({
  onHost,
}: { onHost?: (event: ObservedHost) => void } = {}): Promise<Box> => {
  await ensureSeatbelt(release());
  const developerDir = await developerDirOf();
  const dirs = makePrivateDirs();
  writeShims(dirs.bin);
  const hub = openHub({ dirs, onHost, loopback: true });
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
      const proxyPort = endpoint !== null && 'port' in endpoint ? endpoint.port : null;
      const profile = buildProfile(
        profileSpecOf({
          run: spec,
          box: dirs,
          developerDir,
          real: realPath,
          proxyPort,
          masked: nestedGit({ roots: spec.readOnly.map(realPath), cache: nestedGitCache }).map(
            ({ path }) => path,
          ),
        }),
      );
      const env = sandboxEnv({
        env: spec.env,
        box: dirs,
        pathDirs: spec.pathDirs,
        locked: true,
        ...(proxyPort === null ? {} : { proxyPort }),
        platform: quirksEnv({ developerDir, tmp: dirs.tmp }),
      });
      if (hasLimits(spec.limits)) {
        warnOnce({ key: 'no-cgroups', message: NO_CGROUPS });
      }
      const launcher = niceArgs({
        limits: spec.limits,
        bin: SANDBOX_EXEC,
        args: seatbeltArgs({ profile, argv: spec.argv }),
      });
      const { done, kill, pid } = spawnJailed({
        bin: launcher.bin,
        args: launcher.args,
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
