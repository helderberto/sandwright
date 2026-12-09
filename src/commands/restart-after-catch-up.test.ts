import type { RunReport } from '#/summary';
import type { RunContext } from './run-items.ts';
import { restartAfterCatchUp } from './restart-after-catch-up.ts';

const report = {
  outcome: { commits: 1, completed: true },
  pr: 'u',
  merge: 'm',
} as unknown as RunReport;
const stale = { pull: 21, base: 'main', reason: 'conflicts in a.ts', issues: [11] };

const context = (gh: (args: readonly string[]) => Promise<string>) =>
  ({ landing: { tools: { gh, git: async () => '' } } }) as unknown as RunContext;

describe('restartAfterCatchUp', () => {
  it('does nothing on the first failed attempt', async () => {
    const gh = vi.fn(async () => '');
    const run = vi.fn(async () => report);

    await restartAfterCatchUp({
      pick: { stale, retry: false },
      context: context(gh),
      run,
      warn: vi.fn(),
    });

    expect(gh).not.toHaveBeenCalled();
    expect(run).not.toHaveBeenCalled();
  });

  it('warns and goes on when the restart itself breaks', async () => {
    const warn = vi.fn();
    const gh = vi.fn(async () => {
      throw new Error('gh is down');
    });

    await restartAfterCatchUp({
      pick: { stale, retry: true },
      context: context(gh),
      run: async () => report,
      warn,
    });

    expect(warn).toHaveBeenCalledWith(expect.stringContaining('gh is down'));
  });
});
