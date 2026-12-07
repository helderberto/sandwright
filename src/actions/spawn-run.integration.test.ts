import { readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { SANDWRIGHT_BIN, spawnRun } from './spawn-run.ts';
import { existsSync } from 'node:fs';

describe('spawnRun', () => {
  it('starts the bin detached in the repo, its output in the log, told its start lock', async ({
    tempDir,
  }) => {
    const bin = join(tempDir, 'fake-sandwright.js');
    await writeFile(
      bin,
      'console.log(JSON.stringify({ cwd: process.cwd(), argv: process.argv.slice(2), lock: process.env.SANDWRIGHT_START_LOCK, lineage: process.env.SANDWRIGHT_LINEAGE, resume: process.env.SANDWRIGHT_RESUME }));\n',
    );
    const logPath = join(tempDir, 'logs', 'retry.log');

    const startLock = join(tempDir, 'control', 'a.starting');

    const pid = await spawnRun({
      repo: tempDir,
      argv: ['run', 'a.md'],
      logPath,
      startLock,
      lineage: { kind: 'continue', runId: 'sandwright-a-20261205-0930' },
      env: { SANDWRIGHT_RESUME: '1:5000' },
      bin,
    });

    expect(pid).toBeGreaterThan(0);
    await vi.waitFor(
      async () => {
        const output = JSON.parse(await readFile(logPath, 'utf8')) as {
          cwd: string;
          argv: string[];
          lock: string;
          lineage: string;
          resume: string;
        };
        expect(output.argv).toEqual(['run', 'a.md']);
        expect(output.lock).toBe(startLock);
        expect(output.lineage).toBe('continue:sandwright-a-20261205-0930');
        expect(output.resume).toBe('1:5000');
        expect(output.cwd).toContain('sandwright-');
      },
      { timeout: 10_000, interval: 50 },
    );
  });

  it('points at the sandwright bin in this checkout', () => {
    expect(existsSync(SANDWRIGHT_BIN)).toBe(true);
  });
});
