import { DEFAULT_LABEL_NAMES } from '#/labels';
import { NotStartedError, DEFAULT_SETTINGS } from '#/shared';
import { publishReports } from './publish-reports.ts';

describe('publishReports: a run that never started', () => {
  it('opens no pull request and leaves the agent-ready label, so --issues picks it again', async () => {
    const gh = vi.fn<(args: readonly string[]) => Promise<string>>(async () => '');
    const git = vi.fn<(args: readonly string[]) => Promise<string>>(async () => '');
    const job = {
      brief: '/p.md',
      branch: 'sandwright/7-s1',
      issue: { number: 7, title: 'Fix' },
      pull: null,
    };

    const [report] = await publishReports({
      reports: [{ job, outcome: new NotStartedError() }],
      tools: { gh, git },
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
      merge: true,
    });

    expect(report?.outcome).toBeInstanceOf(NotStartedError);
    expect(report?.pr).toBeUndefined();
    expect(gh).not.toHaveBeenCalled();
    expect(git).not.toHaveBeenCalled();
  });
});
