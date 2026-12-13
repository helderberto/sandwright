import type { Job } from '#/shared';
import type { RunReport } from '#/summary';
import { runOne } from './run-one.ts';
import { runItems, type RunContext } from './run-items.ts';
import type { WatchInput } from './types.ts';

vi.mock('./run-items.ts', () => ({ runItems: vi.fn() }));

const job = {
  brief: '/p/issue-7.md',
  branch: 'sandwright/p-s1',
  issue: { number: 7, title: 'Sort' },
  logPath: '/logs/7.log',
} as unknown as Job;

const report = { job, outcome: { commits: 1, completed: true } } as unknown as RunReport;

const setup = () => {
  const save = vi.fn(async () => {});
  const log = vi.fn();
  const context = {
    save,
    landing: { merge: false, tools: { git: vi.fn(async () => 'refs/heads/main\n') } },
  } as unknown as RunContext;
  const watch = { batchId: 'b1', budget: null, log } as unknown as WatchInput;
  return { save, log, context, watch };
};

describe('runOne', () => {
  it('records the planned job in the watch batch, runs it and returns its report', async () => {
    const { save, log, context, watch } = setup();
    vi.mocked(runItems).mockResolvedValue([report]);

    const result = await runOne({
      label: '#7',
      plan: async () => [job],
      watched: true,
      watch,
      context,
    });

    expect(result).toBe(report);
    expect(save).toHaveBeenCalledWith(expect.objectContaining({ batchId: 'b1' }));
    expect(log).toHaveBeenCalledWith(expect.stringContaining('start  sandwright/p-s1'));
  });

  it('throws when the plan has no job for it', async () => {
    const { context, watch } = setup();

    await expect(
      runOne({ label: '#7', plan: async () => [], watched: true, watch, context }),
    ).rejects.toThrow('No job for #7');
  });
});
