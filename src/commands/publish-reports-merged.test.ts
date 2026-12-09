import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { publishReports, type Landing } from './publish-reports.ts';

const PULL = 'https://github.com/me/app/pull/9';
const job = {
  brief: '/p.md',
  branch: 'sandwright/670-s1',
  issue: { number: 670, title: 'Sort' },
  pull: null,
};

const git = async (args: readonly string[]) => (args[0] === 'log' ? 'fix: x\n' : '');
const ok = async (args: readonly string[]) =>
  args[0] === 'pr' && args[1] === 'create' ? PULL : '';

const land = (merged: NonNullable<Landing['merged']>, gh: Landing['tools']['gh'] = ok) =>
  publishReports({
    reports: [{ job, outcome: { commits: 1, completed: true } }],
    tools: { gh, git },
    secrets: [],
    labels: DEFAULT_LABEL_NAMES,
    settings: DEFAULT_SETTINGS,
    merge: true,
    merged,
  });

describe('publishReports, after a merge', () => {
  it('tells the hook which pull request merged', async () => {
    const merged = vi.fn(async () => {});

    await land(merged);

    expect(merged).toHaveBeenCalledWith({
      job: expect.objectContaining({ branch: job.branch }),
      pr: PULL,
    });
  });

  it('still reports the merge when the hook fails', async () => {
    const merged = vi.fn(async () => {
      throw new Error('disk full');
    });

    const [report] = await land(merged);

    expect(report?.merge).toBe('merged');
  });

  it('does not call the hook when the merge only turns auto-merge on', async () => {
    const merged = vi.fn(async () => {});
    const gh = async (args: readonly string[]) => {
      if (args[1] === 'merge' && !args.includes('--auto')) {
        throw new Error('blocked');
      }
      return ok(args);
    };

    await land(merged, gh);

    expect(merged).not.toHaveBeenCalled();
  });
});
