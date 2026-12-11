import { writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { awaitStart } from './await-start.ts';
import { spawnRun } from './spawn-run.ts';
import { takeStartLock } from './start-lock.ts';

const wait = { waitMs: 3000, pollMs: 20 };

const start = async ({ tempDir, script }: { tempDir: string; script: string }) => {
  const bin = join(tempDir, 'child.js');
  await writeFile(bin, script);
  const startLock = join(tempDir, 'control', 'a.starting');
  const logPath = join(tempDir, 'logs', 'a.log');
  await takeStartLock({ path: startLock, now: new Date() });
  const pid = await spawnRun({ repo: tempDir, argv: [], logPath, startLock, lineage: null, bin });
  return { lock: startLock, pid, logPath };
};

const withLock = "const lock = process.env.SANDWRIGHT_START_LOCK; const fs = require('node:fs');\n";

describe('awaitStart', () => {
  it('is queued once the child releases the lock', async ({ tempDir }) => {
    const started = await start({
      tempDir,
      script: `${withLock}setTimeout(() => fs.rmSync(lock), 100); setTimeout(() => {}, 1500);`,
    });

    expect(await awaitStart({ ...started, ...wait })).toEqual({ kind: 'queued' });
  });

  it('fails with the reason the child marked on the lock', async ({ tempDir }) => {
    const started = await start({
      tempDir,
      script: `${withLock}fs.writeFileSync(lock, JSON.stringify({ failed: { reason: 'no config', at: 'now' } })); setTimeout(() => {}, 1500);`,
    });

    expect(await awaitStart({ ...started, ...wait })).toEqual({
      kind: 'failed',
      reason: 'no config',
    });
  });

  it('fails with the log when the child dies holding the lock', async ({ tempDir }) => {
    const started = await start({
      tempDir,
      script: "console.error('ENOENT: copyfile a b'); process.exit(1);",
    });

    expect(await awaitStart({ ...started, ...wait })).toEqual({
      kind: 'failed',
      reason: 'ENOENT: copyfile a b',
    });
  });

  it('is still preparing when the child outlasts the wait', async ({ tempDir }) => {
    const started = await start({ tempDir, script: 'setTimeout(() => {}, 1500);' });

    expect(await awaitStart({ ...started, waitMs: 150, pollMs: 20 })).toEqual({
      kind: 'preparing',
    });
  });
});
