import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it, runRecord } from '#/test-support';
import { readRunRecords, writeRunRecord } from './run-store.ts';

describe('the run file', () => {
  it('is the run record, named by the run id, stamped with the time of each write', async ({
    tempDir,
  }) => {
    const record = runRecord({ sessionId: 'abc-123' });
    await writeRunRecord({ dir: tempDir, record, now: () => '2026-12-06T08:00:00.000Z' });
    const file = JSON.parse(await readFile(join(tempDir, `${record.id}.json`), 'utf8'));
    expect(file).toMatchObject({
      version: 1,
      id: record.id,
      agent: 'claude-code',
      sessionId: 'abc-123',
      worktree: record.worktree,
      updatedAt: '2026-12-06T08:00:00.000Z',
    });
  });

  it('is read back as written', async ({ tempDir }) => {
    const record = runRecord({ status: 'done' });
    await writeRunRecord({ dir: tempDir, record, now: () => record.updatedAt });
    expect(await readRunRecords({ dir: tempDir })).toEqual([record]);
  });
});
