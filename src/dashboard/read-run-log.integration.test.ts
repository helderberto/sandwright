import { mkdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { readRunLog } from './read-run-log.ts';

describe('readRunLog', () => {
  it('reads the last lines of a log inside the logs folder, masked', async ({ tempDir }) => {
    const logsDir = join(tempDir, 'logs');
    await mkdir(logsDir);
    const logPath = join(logsDir, 'run.log');
    await writeFile(logPath, 'one\ntwo\ntoken ghp_abcdefghij1234\n');

    expect(await readRunLog({ logPath, logsDir, count: 2 })).toEqual(['two', 'token ***']);
  });

  it('masks the secret values given', async ({ tempDir }) => {
    const logPath = join(tempDir, 'run.log');
    await writeFile(logPath, 'token plain-looking-value-123\n');

    expect(
      await readRunLog({
        logPath,
        logsDir: tempDir,
        count: 2,
        secrets: ['plain-looking-value-123'],
      }),
    ).toEqual(['token ***']);
  });

  it('reads a missing log as no lines', async ({ tempDir }) => {
    expect(
      await readRunLog({ logPath: join(tempDir, 'missing.log'), logsDir: tempDir, count: 5 }),
    ).toEqual([]);
  });

  it('refuses a log outside the logs folder, whatever the record says', async ({ tempDir }) => {
    const logsDir = join(tempDir, 'logs');
    const logPath = join(tempDir, 'secret.txt');
    await writeFile(logPath, 'not a log\n');

    expect(await readRunLog({ logPath, logsDir, count: 5 })).toBeNull();
    expect(
      await readRunLog({ logPath: join(logsDir, '..', 'secret.txt'), logsDir, count: 5 }),
    ).toBeNull();
  });
});
