import type { Exec } from '#/exec';
import { mergePullRequest, publishRun } from '#/issues';
import { mergeIntoHead } from '#/merge';
import type { RunReport } from '#/summary';

export interface Landing {
  readonly tools: { gh: Exec; git: Exec };
  readonly secrets: readonly string[];
  // Merge what finished: issue runs on GitHub, brief runs into the checked-out branch.
  readonly merge: boolean;
}

const settle = <T>(work: Promise<T>) =>
  work.then(
    (value) => value,
    (error: unknown) => (error instanceof Error ? error : new Error(String(error))),
  );

// Finished with commits, and passed its checks when the project has some.
const isFinished = ({ outcome }: RunReport) =>
  !(outcome instanceof Error) && outcome.completed && outcome.commits > 0;

const landOne = async ({ report, landing }: { report: RunReport; landing: Landing }) => {
  const { tools, secrets, merge } = landing;
  const { branch, issue } = report.job;
  if (!isFinished(report)) {
    return report;
  }
  if (issue === null) {
    return merge
      ? {
          ...report,
          merge: await settle(mergeIntoHead({ git: tools.git, run: { branch, secrets } })),
        }
      : report;
  }
  const pr = await settle(publishRun({ tools, run: { branch, issue, secrets, draft: !merge } }));
  if (pr instanceof Error || !merge) {
    return { ...report, pr };
  }
  return { ...report, pr, merge: await settle(mergePullRequest({ gh: tools.gh, url: pr })) };
};

// One run at a time, so two runs never merge into the same branch at once.
export const publishReports = ({
  reports,
  ...landing
}: Landing & { reports: readonly RunReport[] }): Promise<readonly RunReport[]> =>
  reports.reduce<Promise<readonly RunReport[]>>(
    async (previous, report) => [...(await previous), await landOne({ report, landing })],
    Promise.resolve([]),
  );
