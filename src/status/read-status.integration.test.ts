import { readdir, readFile, stat } from 'node:fs/promises';
import { join } from 'node:path';
import { writeRunRecord } from '#/run-state';
import { it, runRecord } from '#/test-support';
import { readStatus } from './read-status.ts';

const snapshot = async (dir: string) =>
  Promise.all(
    (await readdir(dir)).map(async (name) => ({
      name,
      content: await readFile(join(dir, name), 'utf8'),
      mtimeMs: (await stat(join(dir, name))).mtimeMs,
    })),
  );

describe('readStatus', () => {
  it('reads the runs folder into the table, and never writes to it', async ({ tempDir }) => {
    await writeRunRecord({
      dir: tempDir,
      record: runRecord({ status: 'running', pid: process.pid }),
    });
    const before = await snapshot(tempDir);

    const lines = await readStatus({
      dir: tempDir,
      now: new Date('2026-12-05T12:00:00.000Z'),
      width: Infinity,
      color: false,
    });

    expect(lines[2]).toMatch(/^ {2}running {2}fix-login/);
    expect(await snapshot(tempDir)).toEqual(before);
  });

  it('shows no runs for a folder not made yet', async ({ tempDir }) => {
    const lines = await readStatus({
      dir: join(tempDir, 'runs'),
      now: new Date(),
      width: 80,
      color: false,
    });

    expect(lines).toEqual(['No runs in the last seven days. Start one with sandwright run.']);
    expect(await readdir(tempDir)).toEqual([]);
  });
});
