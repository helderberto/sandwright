import { readdir } from 'node:fs/promises';
import { join } from 'node:path';
import { writeRunRecord } from '#/run-state';
import { it, runRecord } from '#/test-support';
import { createActionDeps } from './create-action-deps.ts';

const setup = (tempDir: string) => {
  const dirs = {
    runsDir: join(tempDir, 'runs'),
    controlDir: join(tempDir, 'control'),
    logsDir: join(tempDir, 'logs'),
  };
  return { dirs, deps: createActionDeps(dirs) };
};

describe('createActionDeps', () => {
  it('reads and removes run records in the runs folder', async ({ tempDir }) => {
    const { dirs, deps } = setup(tempDir);
    const record = runRecord({ status: 'done' });
    await writeRunRecord({ dir: dirs.runsDir, record });

    expect(await deps.readRecord(record.id)).toEqual(record);
    expect(await deps.readRecords()).toEqual([record]);
    await deps.removeRecord(record.id);
    expect(await deps.readRecord(record.id)).toBeNull();
  });

  it('writes stop requests to the control folder', async ({ tempDir }) => {
    const { dirs, deps } = setup(tempDir);

    await deps.requestStop('run-a');

    expect(await readdir(dirs.controlDir)).toEqual(['run-a.json']);
  });

  it('tells a sandwright run from any other process', async ({ tempDir }) => {
    const { deps } = setup(tempDir);

    expect(await deps.isSandwrightProcess(process.pid)).toBe(false);
    expect(await deps.isSandwrightProcess(2 ** 22 + 1)).toBe(false);
  });
});
