import type { Exec } from '#/exec';
import type { LabelNames } from '#/labels';
import { holdPull, mergePullRequest, publishFollowUp, publishRun, publishToPull } from '#/issues';
import { mergeIntoHead, readBaseState } from '#/merge';
import { runId } from '#/run-state';
import { prefixesOf, type Job, type MainCheck, type RunRecord, type Settings } from '#/shared';
import type { RunReport } from '#/summary';
import { afterMerge } from './after-merge.ts';
import { holdForPerson } from './hold-for-person.ts';
import { heldProposal } from './held-proposal.ts';

type LandingJob = RunReport['job'] & Pick<Job, 'pull'>;

interface LandingReport<J extends LandingJob> extends RunReport {
  readonly job: J;
}

export interface Landing<J extends LandingJob = LandingJob> {
  // records lets a watch continue the branch an earlier run kept.
  readonly tools: {
    gh: Exec;
    git: Exec;
    records?: () => Promise<readonly RunRecord[]>;
  };
  readonly secrets: readonly string[];
  readonly labels: LabelNames;
  readonly settings: Settings;
  // Merge what finished: issue runs on GitHub, brief runs into the checked-out branch.
  readonly merge: boolean;
  // Brings a pull request's branch up to date with base, such as origin/main, before its merge.
  // Throws the reason it can't. Without it, a branch merges as it is.
  // Paths where a run with criteria only a person can check waits as a draft, issue open.
  readonly holdPaths?: readonly string[];
  readonly update?: (input: { job: J; base: string }) => Promise<void>;
  readonly merged?: (input: { job: J; pr: string }) => Promise<void>;
  // Checks main once a pull request merged. wasGreen: the merge before it left main green.
  readonly mainCheck?: (input: { job: J; pr: string; wasGreen: boolean }) => Promise<MainCheck>;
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
  settings,
}: {
  tools: Landing['tools'];
  branch: string;
  url: string;
  settings: Settings['merge'];
}) => {
  const { base, conflicts } = await readBaseState({ git: tools.git, branch });
  if (conflicts.length > 0) {
    throw new Error(
      `it doesn't merge cleanly into ${base}: it conflicts in ${conflicts.join(', ')}`,
    );
  }
  return mergePullRequest({ gh: tools.gh, url, branch, settings });
};

// Merged one at a time, each pull request made before the others needs main merged in first.
const upToDate = async <J extends LandingJob>({
  landing,
  job,
}: {
  landing: Landing<J>;
  job: J;
}) => {
  if (landing.update === undefined) {
    return;
  }
  const { base, behind } = await readBaseState({ git: landing.tools.git, branch: job.branch });
  if (behind > 0) {
    await landing.update({ job, base: `origin/${base}` });
  }
};

// Where sandwright's branches start: the configured prefix, and those earlier runs used.
const prefixes = async ({ settings, tools }: Pick<Landing, 'settings' | 'tools'>) =>
  prefixesOf({
    current: settings.branchPrefix,
    records: await (tools.records ?? (async () => []))(),
  });

// Main is green unless the last check left it red: a merged revert makes it green again.
const greenAfter = (reports: readonly RunReport[]) => {
  const last = reports.findLast(({ mainCheck }) => mainCheck !== undefined)?.mainCheck;
  return last === undefined || last.passed || typeof last.revert === 'string';
};

const landOne = async <J extends LandingJob>({
  report,
  landing,
  wasGreen,
}: {
  report: LandingReport<J>;
  landing: Landing<J>;
  wasGreen: boolean;
}) => {
  const { tools, secrets, labels, settings } = landing;
  // GitHub refuses to merge a draft, so a draft pull request waits for a person.
  const mergePull = landing.merge && !settings.pullRequest.draft;
  const { branch, issue, pull } = report.job;
  if (!isFinished(report)) {
    return report;
  }
  const reviews = report.outcome instanceof Error ? [] : (report.outcome.reviews ?? []);
  const proposed = report.outcome instanceof Error ? undefined : report.outcome.proposal;
  const failFirst = report.outcome instanceof Error ? undefined : report.outcome.failFirst;
  const flaky = report.outcome instanceof Error ? undefined : report.outcome.flaky;
  if (proposed !== undefined) {
    return heldProposal(report);
  }
  const needsYou = report.outcome instanceof Error ? [] : (report.outcome.needsYou ?? []);
  const forPerson =
    issue === null
      ? false
      : await settle(
          holdForPerson({
            git: tools.git,
            run: { branch, needsYou, holdPaths: landing.holdPaths ?? [] },
          }),
        );
  if (forPerson instanceof Error) {
    return { ...report, pr: forPerson };
  }
  if (issue === null) {
    return landing.merge
      ? {
          ...report,
          merge: await settle(
            mergeIntoHead({
              git: tools.git,
              run: { branch, secrets, prefixes: await prefixes(landing) },
            }),
          ),
        }
      : report;
  }
  const updated = mergePull ? await settle(upToDate({ landing, job: report.job })) : undefined;
  // A pull request the review opened is pushed and open already: it only needs merging.
  const reviewed = report.outcome instanceof Error ? undefined : report.outcome.pull;
  const pr =
    pull === null && reviewed !== undefined
      ? reviewed.url
      : await settle(
          pull === null
            ? publishRun({
                tools,
                run: {
                  branch,
                  issue,
                  secrets,
                  labels,
                  pullRequest: settings.pullRequest,
                  draft: !mergePull,
                  reviews,
                  ...(failFirst && { failFirst }),
                  ...(flaky && { flaky }),
                  ...(forPerson && { held: needsYou }),
                },
              })
            : publishToPull({ tools, run: { pull, issue, secrets, labels, reviews } }),
        );
  if (pr instanceof Error) {
    return { ...report, pr };
  }
  if (forPerson) {
    const alreadyOpen = pull !== null || reviewed !== undefined;
    const drafted = alreadyOpen
      ? await settle(holdPull({ gh: tools.gh, run: { pr, criteria: needsYou, secrets } }))
      : undefined;
    return { ...report, pr: drafted instanceof Error ? drafted : pr };
  }
  const followUp = () =>
    needsYou.length === 0
      ? {}
      : settle(
          publishFollowUp({
            gh: tools.gh,
            run: { issue, pr, runId: runId(branch), criteria: needsYou, secrets, labels },
          }),
        ).then((made) => ({ followUp: made }));
  if (!mergePull) {
    return { ...report, pr, ...(await followUp()) };
  }
  if (updated instanceof Error) {
    return { ...report, pr, merge: updated };
  }
  const merged = await settle(mergeClean({ tools, branch, url: pr, settings: settings.merge }));
  if (merged instanceof Error) {
    return { ...report, pr, merge: merged };
  }
  const mainCheck = await afterMerge({ merged, landing, run: { job: report.job, pr, wasGreen } });
  return {
    ...report,
    pr,
    merge: merged,
    ...(mainCheck === undefined ? {} : { mainCheck }),
    ...(await followUp()),
  };
};

// One run at a time, so two runs never merge into the same branch at once.
export const publishReports = <J extends LandingJob>({
  reports,
  ...landing
}: Landing<J> & { reports: readonly LandingReport<J>[] }): Promise<readonly RunReport[]> =>
  reports.reduce<Promise<readonly RunReport[]>>(async (previous, report) => {
    const done = await previous;
    return [...done, await landOne({ report, landing, wasGreen: greenAfter(done) })];
  }, Promise.resolve([]));
