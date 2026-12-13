import { execFile } from 'node:child_process';
import { REAL_HOME } from './vm-constants.ts';
import type { VmExec } from './probe-vm.ts';

// limactl and ssh find the VM from the account's own home, whatever $HOME a caller set.
export const hostEnv = (): Readonly<Record<string, string>> => ({
  PATH: process.env.PATH ?? '',
  HOME: REAL_HOME,
});

const PROBE_TIMEOUT_MS = 30_000;

export const hostExec: VmExec = ({ bin, args, timeoutMs }) =>
  new Promise((resolve) => {
    execFile(
      bin,
      [...args],
      { env: hostEnv(), timeout: timeoutMs ?? PROBE_TIMEOUT_MS, maxBuffer: 1024 * 1024 },
      (error, stdout, stderr) => {
        resolve({
          ok: error === null,
          stdout,
          error:
            stderr.trim() === '' ? (error?.message ?? '') : (stderr.trim().split('\n')[0] ?? ''),
          missing: error !== null && 'code' in error && error.code === 'ENOENT',
        });
      },
    );
  });
