import { readdirSync } from 'node:fs';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { takeStopRequests, watchControl, writeStopRequest } from './control.ts';

const since = '2026-12-05T09:30:00.000Z';
const later = new Date('2026-12-05T09:45:00.000Z');

describe('writeStopRequest', () => {
  it('writes a stop request named after the run, creating the folder', async ({ tempDir }) => {
    const dir = join(tempDir, 'control');

    await writeStopRequest({ dir, runId: 'run-a', now: later });

    expect(await readdir(dir)).toEqual(['run-a.json']);
    expect(JSON.parse(await readFile(join(dir, 'run-a.json'), 'utf8'))).toEqual({
      action: 'stop',
      requestedAt: '2026-12-05T09:45:00.000Z',
    });
  });

  it('refuses an id that could leave the folder', async ({ tempDir }) => {
    await expect(writeStopRequest({ dir: tempDir, runId: '../x', now: later })).rejects.toThrow(
      'Invalid run id',
    );
  });
});

describe('takeStopRequests', () => {
  it("takes this batch's requests, deleting them, and leaves other batches' alone", async ({
    tempDir,
  }) => {
    await writeStopRequest({ dir: tempDir, runId: 'run-a', now: later });
    await writeStopRequest({ dir: tempDir, runId: 'other', now: later });

    expect(await takeStopRequests({ dir: tempDir, runIds: ['run-a', 'run-b'], since })).toEqual([
      'run-a',
    ]);
    expect(await readdir(tempDir)).toEqual(['other.json']);
  });

  it('drops a request made before the batch started, or one it cannot read', async ({
    tempDir,
  }) => {
    await writeStopRequest({
      dir: tempDir,
      runId: 'run-a',
      now: new Date('2026-12-04T09:00:00.000Z'),
    });
    await writeFile(join(tempDir, 'run-b.json'), '{"action":');

    expect(await takeStopRequests({ dir: tempDir, runIds: ['run-a', 'run-b'], since })).toEqual([]);
    expect(await readdir(tempDir)).toEqual([]);
  });

  it('finds nothing when the folder does not exist yet', async ({ tempDir }) => {
    expect(
      await takeStopRequests({ dir: join(tempDir, 'missing'), runIds: ['run-a'], since }),
    ).toEqual([]);
  });
});

describe('watchControl', () => {
  it('calls back for each stop request it finds, until closed', async ({ tempDir }) => {
    const onStop = vi.fn();
    const watcher = watchControl({ dir: tempDir, runIds: ['run-a'], since, onStop, intervalMs: 5 });

    await writeStopRequest({ dir: tempDir, runId: 'run-a', now: later });
    await vi.waitFor(() => expect(onStop).toHaveBeenCalledWith('run-a'), {
      timeout: 10_000,
    });
    watcher.close();

    expect(onStop).toHaveBeenCalledTimes(1);
  });

  it('reports a stop before the next request is deleted, so none is consumed unreported', async ({
    tempDir,
  }) => {
    await writeStopRequest({ dir: tempDir, runId: 'run-a', now: later });
    await writeStopRequest({ dir: tempDir, runId: 'run-b', now: later });
    const onStop = vi.fn((runId: string) => ({ runId, left: readdirSync(tempDir) }));
    const watcher = watchControl({
      dir: tempDir,
      runIds: ['run-a', 'run-b'],
      since,
      onStop,
      intervalMs: 60_000,
    });

    await vi.waitFor(() => expect(onStop).toHaveBeenCalledTimes(2), { timeout: 10_000 });
    watcher.close();

    expect(onStop.mock.results[0]?.value).toEqual({ runId: 'run-a', left: ['run-b.json'] });
  });
});
