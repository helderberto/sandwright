import type { SaveRecord } from '#/run-state';
import { MACHINE_EXHAUSTED, MACHINE_PAUSED, stopKind, type RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import { machineStall } from './machine-stall.ts';

const REPO = '/me/app';
const DOWN = 'The agent exited 137: Killed';

const record = runRecord({
  id: '1',
  repo: REPO,
  issue: { number: 7, title: 'Sort' },
  status: 'failed',
  error: DOWN,
});

const stall = async ({ paused, issue }: { paused: boolean; issue: number | null }) => {
  const save = vi.fn<SaveRecord>(async () => {});
  const raise = vi.fn(async () => paused);
  await machineStall({
    raise,
    mark: { records: async () => [record], save, repo: REPO },
  })({ issue });
  return { save, raise };
};

const saved = (save: ReturnType<typeof vi.fn<SaveRecord>>): RunRecord =>
  save.mock.calls[0]?.[0] as RunRecord;

describe('machineStall', () => {
  it('marks the run for a person when doctor passes, so no pause is raised', async () => {
    const { save } = await stall({ paused: false, issue: 7 });

    expect(saved(save).error).toBe(`${MACHINE_EXHAUSTED}${DOWN}`);
  });

  it('marks the run for a person when the machine is paused too, or Needs you never shows it', async () => {
    const { save, raise } = await stall({ paused: true, issue: 7 });

    expect(raise).toHaveBeenCalledTimes(1);
    expect(saved(save).error).toBe(`${MACHINE_PAUSED}${DOWN}`);
    expect(stopKind(saved(save))).toBe('agent');
  });

  it('raises the pause and marks nothing for a machine that kept failing its checks', async () => {
    const { save, raise } = await stall({ paused: true, issue: null });

    expect(raise).toHaveBeenCalledTimes(1);
    expect(save).not.toHaveBeenCalled();
  });
});
