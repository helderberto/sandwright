import { spawn } from 'node:child_process';

// Holds a pipe to the host. When the host dies, even by SIGKILL, the pipe closes and the group dies.
// macOS has no PID namespace, so this stands in for one. A command that calls setsid leaves the
// group, and this can't reach it: a known limit.
const SCRIPT = 'cat >/dev/null; kill -KILL -- "-$1" 2>/dev/null';

// Returns a stop that retires the watchdog, so a finished group's pid can't be hit by mistake.
export const startWatchdog = (pid: number | undefined): (() => void) => {
  if (pid === undefined) {
    return () => {};
  }
  const dog = spawn('/bin/sh', ['-c', SCRIPT, 'watchdog', String(pid)], {
    detached: true,
    stdio: ['pipe', 'ignore', 'ignore'],
  });
  dog.unref();
  dog.stdin.on('error', () => {});
  return () => {
    dog.kill('SIGKILL');
  };
};
