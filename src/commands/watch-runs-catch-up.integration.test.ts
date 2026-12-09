import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { triageRuns } from '#/shared';
import { it } from '#/test-support';
import { BRANCH, watchIn } from './watch-runs-catch-up-support.ts';

describe('watchRuns catch-up', () => {
  it("catches up a pull request that conflicts, on the pull request's branch, as a pr run", async ({
    tempDir,
  }) => {
    const { done, runner, records } = watchIn({
      tempDir,
      outcome: { commits: 1, completed: true },
      waits: 2,
    });

    await done;

    expect(runner).toHaveBeenCalledTimes(1);
    expect(runner).toHaveBeenCalledWith(
      expect.objectContaining({ branch: BRANCH, pull: expect.objectContaining({ number: 21 }) }),
      expect.anything(),
    );
    expect(records()).toEqual([expect.objectContaining({ origin: 'pr', status: 'done' })]);
  });

  it('tries twice, then leaves the run in Needs attention, naming the files', async ({
    tempDir,
  }) => {
    const { done, runner, records } = watchIn({
      tempDir,
      outcome: { commits: 0, completed: false },
      waits: 3,
    });

    await done;

    expect(runner).toHaveBeenCalledTimes(2);
    // Both attempts work on the pull request's branch, so they share its record.
    const [record] = records();
    expect(records()).toHaveLength(1);
    expect(record).toMatchObject({
      status: 'failed',
      error: "Couldn't catch up with main: conflicts in src/sort.ts",
      prUrl: null,
    });
    expect(record && triageRuns({ runs: [record] }).get(record.id)?.attention).toBe(true);
  });

  it('waits for a machine-wide slot under maxAgents', async ({ tempDir }) => {
    const slots = { dir: join(tempDir, 'slots'), max: 1, intervalMs: 5 };
    const otherBatch = join(slots.dir, '0.json');
    await mkdir(slots.dir, { recursive: true });
    await writeFile(otherBatch, JSON.stringify({ pid: process.pid, runId: 'other' }));
    const { done, runner, records } = watchIn({
      tempDir,
      outcome: { commits: 1, completed: true },
      waits: 2,
      slots,
    });

    await vi.waitFor(() => {
      expect(records()).toMatchObject([{ waitingFor: { reason: 'machine', limit: 1 } }]);
    });
    expect(runner).not.toHaveBeenCalled();
    await rm(otherBatch);
    await done;

    expect(runner).toHaveBeenCalledTimes(1);
    expect(records()).toEqual([expect.objectContaining({ origin: 'pr', status: 'done' })]);
  });
});
