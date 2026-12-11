import { execFileSync } from 'node:child_process';

const psState = (pid: number) => {
  try {
    return execFileSync('ps', ['-o', 'stat=', '-p', String(pid)], {
      encoding: 'utf8',
      stdio: ['ignore', 'pipe', 'ignore'],
    });
  } catch {
    return '';
  }
};

interface Options {
  readonly processState?: (pid: number) => string;
}

// Signal 0 checks the process exists without touching it.
// A zombie still passes it, so ps tells a defunct process apart.
export const isProcessAlive = (pid: number, { processState = psState }: Options = {}) => {
  try {
    process.kill(pid, 0);
  } catch (error) {
    return (error as NodeJS.ErrnoException).code === 'EPERM';
  }
  return !processState(pid).trim().startsWith('Z');
};
