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
    vi.setSystemTime(new Date('2026-12-05T10:00:00.000Z'));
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

  // Seatbelt blocks ps inside a sandwright run. CI runs this test outside any sandbox.
  it.skipIf(process.env.SANDWRIGHT_SANDBOX === '1')(
    "reads a process's command and start time, and knows one that has exited",
    async ({ tempDir }) => {
      const { deps } = setup(tempDir);

      const info = await deps.inspectProcess(process.pid);

      expect(info).toMatchObject({ kind: 'found', command: expect.stringContaining('node') });
      expect(info.kind === 'found' ? info.startedAt?.getTime() : 0).toBeLessThanOrEqual(Date.now());
      expect(await deps.inspectProcess(2 ** 22 + 1)).toEqual({ kind: 'gone' });
    },
  );
});
