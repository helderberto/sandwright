import { spawn } from 'node:child_process';
import { once } from 'node:events';
import { mkdir, open } from 'node:fs/promises';
import { dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { START_LOCK_ENV } from './constants.ts';
import { lineageEnv } from './lineage.ts';
import type { SpawnRunInput } from './types.ts';

// The CLI this code ships in, so a new run uses the same sandwright.
export const SANDWRIGHT_BIN = fileURLToPath(new URL('../../bin/sandwright.js', import.meta.url));

// Starts sandwright detached, in its own process group, writing to the log: it outlives the caller,
// and Ctrl-C in the caller's terminal doesn't reach it.
export const spawnRun = async ({
  repo,
  argv,
  logPath,
  startLock,
  lineage,
  env = {},
  bin = SANDWRIGHT_BIN,
}: SpawnRunInput & { bin?: string }): Promise<number> => {
  await mkdir(dirname(logPath), { recursive: true });
  const log = await open(logPath, 'a');
  try {
    const child = spawn(process.execPath, [bin, ...argv], {
      cwd: repo,
      env: {
        ...process.env,
        [START_LOCK_ENV]: startLock,
        ...(lineage === null ? {} : lineageEnv(lineage)),
        ...env,
      },
      detached: true,
      stdio: ['ignore', log.fd, log.fd],
    });
    await once(child, 'spawn');
    child.unref();
    if (child.pid === undefined) {
      throw new Error('sandwright run did not start');
    }
    return child.pid;
  } finally {
    await log.close();
  }
};
