import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import type { RunRecord } from '#/shared';
import { publishReports } from './publish-reports.ts';

// Opens the pull request of a run you approved over its reviewer. It merges nothing.
export const publishApproved = async (
  record: RunRecord,
  {
    gh,
    git,
    secrets,
    labels,
  }: { gh: Exec; git: Exec; secrets: readonly string[]; labels: LabelNames },
): Promise<string> => {
  const [report] = await publishReports({
    reports: [
      {
        job: { brief: record.brief, branch: record.branch, issue: record.issue, pull: null },
        outcome: { commits: record.commits ?? 0, completed: true, reviews: record.reviews },
      },
    ],
    tools: { gh, git },
    secrets,
    labels,
    merge: false,
  });
  if (report?.pr instanceof Error) {
    throw report.pr;
  }
  if (report?.pr === undefined) {
    throw new Error('No commits to publish');
  }
  return report.pr;
};
