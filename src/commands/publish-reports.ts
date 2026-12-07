import type { Exec } from '#/exec';
import { mergePullRequest, publishRun, publishToPull } from '#/issues';
import { mergeIntoHead, readBaseState } from '#/merge';
import type { Job } from '#/shared';
import type { RunReport } from '#/summary';

interface LandingReport extends RunReport {
  readonly job: RunReport['job'] & Pick<Job, 'pull'>;
}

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

// Checked locally first: GitHub may not have recomputed mergeability after another merge.
const mergeClean = async ({
  tools,
  branch,
  url,
}: {
  tools: Landing['tools'];
  branch: string;
  url: string;
}) => {
  const { base, conflicts } = await readBaseState({ git: tools.git, branch });
  if (conflicts.length > 0) {
    throw new Error(
      `it doesn't merge cleanly into ${base}: it conflicts in ${conflicts.join(', ')}`,
    );
  }
  return mergePullRequest({ gh: tools.gh, url });
};

// A person applies the proposal to the branch, the same way as a branch that changes .github/.
const held = (report: LandingReport) => {
  const brief = report.job.issue === null;
  const error = new Error(
    `it proposes a change to a guarded path: apply the proposal to the branch, then ${brief ? 'merge' : 'push'} it yourself`,
  );
  return brief ? { ...report, merge: error } : { ...report, pr: error };
};

const landOne = async ({ report, landing }: { report: LandingReport; landing: Landing }) => {
  const { tools, secrets, merge } = landing;
  const { branch, issue, pull } = report.job;
  if (!isFinished(report)) {
    return report;
  }
  const reviews = report.outcome instanceof Error ? [] : (report.outcome.reviews ?? []);
  const proposed = report.outcome instanceof Error ? undefined : report.outcome.proposal;
  if (proposed !== undefined) {
    return held(report);
  }
  if (issue === null) {
    return merge
      ? {
          ...report,
          merge: await settle(mergeIntoHead({ git: tools.git, run: { branch, secrets } })),
        }
      : report;
  }
  const pr = await settle(
    pull === null
      ? publishRun({ tools, run: { branch, issue, secrets, draft: !merge, reviews } })
      : publishToPull({ tools, run: { pull, issue, secrets, reviews } }),
  );
  if (pr instanceof Error || !merge) {
    return { ...report, pr };
  }
  return { ...report, pr, merge: await settle(mergeClean({ tools, branch, url: pr })) };
};

// One run at a time, so two runs never merge into the same branch at once.
export const publishReports = ({
  reports,
  ...landing
}: Landing & { reports: readonly LandingReport[] }): Promise<readonly RunReport[]> =>
  reports.reduce<Promise<readonly RunReport[]>>(
    async (previous, report) => [...(await previous), await landOne({ report, landing })],
    Promise.resolve([]),
  );
