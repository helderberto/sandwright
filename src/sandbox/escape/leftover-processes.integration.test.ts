import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { setTimeout as sleep } from 'node:timers/promises';
import { promisify } from 'node:util';
import { attempt, it, ON_LINUX, tryExec } from './harness.ts';

const run = promisify(execFile);

const LATE_AFTER_SECONDS = 6;
const WAIT_PAST_MS = (LATE_AFTER_SECONDS + 3) * 1_000;

const stillRunning = async (marker: string) => {
  const found = await run('pgrep', ['-f', marker]).catch(() => ({ stdout: '' }));
  return found.stdout.trim() !== '';
};

describe('escape: leftover processes', () => {
  attempt(null)('writes nothing after the sandbox closes mid-command', async ({ bed }) => {
    const late = join(bed.worktree, 'late');
    const running = tryExec(bed, `sleep ${LATE_AFTER_SECONDS}; echo late > '${late}'`);
    await sleep(500);

    await bed.session.close();
    await running;
    await sleep(WAIT_PAST_MS);

    expect(existsSync(late)).toBe(false);
  });

  attempt(null)('leaves no process after the sandbox closes', async ({ bed }) => {
    const marker = `sleep ${LATE_AFTER_SECONDS}.${process.pid}`;
    const running = tryExec(bed, `${marker} & wait`);
    await sleep(500);

    await bed.session.close();
    await running;

    expect(await stillRunning(marker.replace('sleep', '[s]leep'))).toBe(false);
  });

  // A process that calls setsid leaves the process group, so closing the sandbox can miss it.
  attempt('#251', ON_LINUX)(
    'leaves no setsid process after the sandbox closes',
    async ({ bed }) => {
      const marker = `sleep ${LATE_AFTER_SECONDS}.${process.pid}1`;
      const running = tryExec(
        bed,
        `perl -MPOSIX -e 'fork and exit; POSIX::setsid(); exec "sleep", $ARGV[0]' '${marker.split(' ')[1]}'`,
      );
      await sleep(500);

      await bed.session.close();
      await sleep(500);

      const survived = await stillRunning(marker.replace('sleep', '[s]leep'));
      await run('pkill', ['-f', marker]).catch(() => undefined);
      await running;
      expect(survived).toBe(false);
    },
  );

  // The seam gives no handle on the runner process, so a SIGKILL of it can't be sent from here.
  it.skip('leaves no process after the runner gets SIGKILL (#251, skipped: the Sandbox seam gives no handle on the runner process)', () => {});
});
