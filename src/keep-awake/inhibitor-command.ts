import type { InhibitorCommand } from './types.ts';

// Both end by themselves once the given process does, so a crash or kill -9 of sandwright never
// leaves the machine held awake.
export const inhibitorCommand = ({
  platform,
  pid,
}: {
  platform: NodeJS.Platform;
  pid: number;
}): InhibitorCommand | null => {
  if (platform === 'darwin') {
    // -i: no idle sleep. -w: until that process exits.
    return { bin: 'caffeinate', args: ['-i', '-w', String(pid)] };
  }
  if (platform === 'linux') {
    return {
      bin: 'systemd-inhibit',
      args: [
        '--what=idle:sleep',
        '--who=sandwright',
        '--why=sandwright run is working',
        '--mode=block',
        // Holds the lock while this process lives: GNU tail returns once the pid is gone.
        'tail',
        `--pid=${pid}`,
        '-f',
        '/dev/null',
      ],
    };
  }
  return null;
};
