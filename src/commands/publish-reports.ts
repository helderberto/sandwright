import type { Exec } from '#/exec';
import { publishRun } from '#/issues';
import type { IssueRef } from '#/shared';
import type { RunReport } from '#/summary';

const issueToPublish = ({ job, outcome }: RunReport): IssueRef | null => {
  if (job.issue === null || outcome instanceof Error) {
    return null;
  }
  return outcome.completed && outcome.commits > 0 ? job.issue : null;
};

export const publishReports = ({
  reports,
  tools,
  secrets,
}: {
  reports: readonly RunReport[];
  tools: { gh: Exec; git: Exec };
  secrets: readonly string[];
}): Promise<readonly RunReport[]> =>
  Promise.all(
    reports.map(async (report) => {
      const issue = issueToPublish(report);
      if (issue === null) {
        return report;
      }
      try {
        return {
          ...report,
          pr: await publishRun({ tools, run: { branch: report.job.branch, issue, secrets } }),
        };
      } catch (error) {
        return { ...report, pr: error instanceof Error ? error : new Error(String(error)) };
      }
    }),
  );
