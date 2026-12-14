import { publishChore } from '#/issues';
import type { RunReport } from '#/summary';
import { afterMerge } from './after-merge.ts';
import { upToDate } from './up-to-date.ts';
import { mergeClean } from './merge-clean.ts';
import type { Landing, LandingJob } from './publish-reports.ts';

// A scheduled brief ends as a labelled pull request, merged when issue runs are.
export const landChore = async <J extends LandingJob>({
  report,
  chore,
  landing,
  wasGreen,
  settle,
}: {
  report: RunReport & { job: J };
  chore: string;
  landing: Landing<J>;
  wasGreen: () => Promise<boolean>;
  settle: <T>(work: Promise<T>) => Promise<T | Error>;
}) => {
  const { tools, secrets, labels, settings } = landing;
  const mergePull = landing.merge && !settings.pullRequest.draft;
  const { branch } = report.job;
  const reviews = report.outcome instanceof Error ? [] : (report.outcome.reviews ?? []);
  const pr = await settle(
    publishChore({
      tools,
      run: {
        branch,
        chore,
        secrets,
        labels,
        pullRequest: settings.pullRequest,
        draft: !mergePull,
        reviews,
      },
    }),
  );
  if (pr instanceof Error || !mergePull) {
    return { ...report, pr };
  }
  const updated = await settle(upToDate({ landing, job: report.job }));
  if (updated instanceof Error) {
    return { ...report, pr, merge: updated };
  }
  const green = await wasGreen();
  const merged = await settle(mergeClean({ tools, branch, url: pr, settings: settings.merge }));
  if (merged instanceof Error) {
    return { ...report, pr, merge: merged };
  }
  const mainCheck = await afterMerge({
    merged,
    landing,
    run: { job: report.job, pr, wasGreen: green },
  });
  return { ...report, pr, merge: merged, ...(mainCheck === undefined ? {} : { mainCheck }) };
};
