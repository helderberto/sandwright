import { checkUsage } from './check-usage.ts';

const now = new Date('2026-12-07T15:00:00.000Z');
const PATH = '/home/me/.local/state/sandwright/usage.json';

const recorded = (recordedAt: string) => ({
  recordedAt,
  fiveHour: { usedPercentage: 62, resetsAt: '2026-12-07T18:00:00.000Z' },
  sevenDay: { usedPercentage: 30, resetsAt: '2026-12-14T09:00:00.000Z' },
});

describe('checkUsage', () => {
  it('reports usage recorded within the hour', async () => {
    const readUsage = vi.fn(async () => recorded('2026-12-07T14:48:00.000Z'));

    await expect(checkUsage({ path: PATH, now, readUsage })).resolves.toEqual({
      id: 'plan-usage',
      label: 'Plan usage',
      status: 'ok',
      detail: 'recorded 12m ago by sandwright statusline: 5h 62% · week 30%',
      fix: null,
    });
    expect(readUsage).toHaveBeenCalledWith(PATH);
  });

  it('warns when the last record is over an hour old', async () => {
    const readUsage = async () => recorded('2026-12-07T12:00:00.000Z');

    await expect(checkUsage({ path: PATH, now, readUsage })).resolves.toMatchObject({
      status: 'warn',
      detail: 'last recorded 3h ago: Claude Code has not run its status line since',
      fix: expect.stringContaining('sandwright statusline'),
    });
  });

  it('warns, with the status line to add, when nothing is recorded', async () => {
    await expect(
      checkUsage({ path: PATH, now, readUsage: async () => null }),
    ).resolves.toMatchObject({
      status: 'warn',
      detail: 'not recorded: the dashboard cannot show how close the plan limit is',
      fix: 'add "statusLine": {"type": "command", "command": "sandwright statusline"} to ~/.claude/settings.json',
    });
  });
});
