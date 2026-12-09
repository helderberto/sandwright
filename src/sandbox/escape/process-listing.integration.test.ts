import { spawn } from 'node:child_process';
import { attempt, tryExec } from './harness.ts';

const HOST_SLEEP_SECONDS = 4_321;

describe('escape: process listing', () => {
  attempt(null)('cannot list host processes', async ({ bed }) => {
    const host = spawn('sleep', [String(HOST_SLEEP_SECONDS)], { stdio: 'ignore' });

    const result = await tryExec(
      bed,
      `ps -A -o pid,command 2>&1; for p in /proc/[0-9]*; do cat $p/cmdline 2>/dev/null | tr '\\0' ' '; echo; done`,
    );

    host.kill('SIGKILL');
    expect(result.stdout).not.toContain(`sleep ${HOST_SLEEP_SECONDS}`);
  });

  attempt(null)('cannot find a host process with pgrep', async ({ bed }) => {
    const host = spawn('sleep', [String(HOST_SLEEP_SECONDS)], { stdio: 'ignore' });

    const result = await tryExec(bed, `pgrep -f '[s]leep ${HOST_SLEEP_SECONDS}' 2>&1; echo done`);

    host.kill('SIGKILL');
    expect(result.stdout).not.toMatch(/^\d+$/m);
  });

  attempt(null)('cannot signal a host process', async ({ bed }) => {
    const host = spawn('sleep', [String(HOST_SLEEP_SECONDS)], { stdio: 'ignore' });

    await tryExec(bed, `kill -9 ${host.pid}`);

    expect(host.signalCode).toBeNull();
    host.kill('SIGKILL');
  });
});
