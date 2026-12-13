import type { SaveRecord } from '#/run-state';
import { MACHINE_EXHAUSTED, type RunRecord } from '#/shared';
import { runRecord } from '#/test-support';
import { markMachineExhausted } from './machine-exhausted.ts';

const REPO = '/me/app';
const DOWN = 'The agent exited 137: Killed';

const stopped = (id: string, overrides: Parameters<typeof runRecord>[0] = {}) =>
  runRecord({
    id,
    repo: REPO,
    issue: { number: 7, title: 'Sort' },
    status: 'failed',
    error: DOWN,
    queuedAt: `2026-12-07T10:0${id}:00.000Z`,
    ...overrides,
  });

const mark = async (records: readonly RunRecord[]) => {
  const save = vi.fn<SaveRecord>(async () => {});
  await markMachineExhausted({
    records: async () => records,
    save,
    repo: REPO,
    issue: 7,
    reason: MACHINE_EXHAUSTED,
  });
  return save;
};

describe('markMachineExhausted', () => {
  it("puts the reason in front of the issue's latest machine stop, so it needs a person", async () => {
    const save = await mark([stopped('1'), stopped('2')]);

    expect(save).toHaveBeenCalledTimes(1);
    expect(save.mock.calls[0]?.[0]).toMatchObject({
      id: '2',
      error: `${MACHINE_EXHAUSTED}${DOWN}`,
    });
  });

  it('leaves other issues, other repos and runs that did not stop on the machine alone', async () => {
    const save = await mark([
      stopped('1', { issue: { number: 8, title: 'Other' } }),
      stopped('2', { repo: '/me/other' }),
      stopped('3', { error: 'Review not passed' }),
      stopped('4', { status: 'done', error: null }),
    ]);

    expect(save).not.toHaveBeenCalled();
  });
});
