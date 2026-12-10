import { rmSync, writeFileSync } from 'node:fs';

export const BEAT_INTERVAL_MS = 1_000;

// A file on the shared mount that the host rewrites every second while a command runs. The VM's
// watcher kills the command when the file stops changing or goes away, which is how a dead host
// ends its commands in the VM: an ssh connection can outlive its client.
export const startHeartbeat = (path: string): { stop: () => void } => {
  const beat = (() => {
    const count = { value: 0 };
    return () => {
      count.value += 1;
      writeFileSync(path, String(count.value));
    };
  })();
  beat();
  const timer = setInterval(beat, BEAT_INTERVAL_MS);
  timer.unref();
  return {
    stop: () => {
      clearInterval(timer);
      rmSync(path, { force: true });
    },
  };
};
