import type { Exec } from '#/exec';
import {
  fetchIssues,
  fetchOpenPulls,
  fetchPull,
  fetchPullContext,
  fetchSpec,
  issuePromptArgs,
  issuePromptFile,
  PLAN_PROMPT,
  PULL_PROMPT,
  pullPromptArgs,
  type Issue,
  type OpenPull,
  type Spec,
} from '#/issues';
import { buildJob } from '#/job';
import { readBaseState } from '#/merge';
import { earlierFrom } from '#/run-state';
import { prefixesOf, type Job, type RunPlan, type RunRecord, type SetupPaths } from '#/shared';
import { adoptBranch } from './adopt-branch.ts';
import { keptRun } from './kept-branch.ts';

interface PlanContext {
  readonly plan: RunPlan;
  readonly stamp: string;
  readonly paths: SetupPaths;
  readonly gh: Exec;
  readonly git: Exec;
  // The run records, so adoption refuses a branch a live run holds. None without it.
  readonly records?: () => Promise<readonly RunRecord[]>;
  // Start issues on new branches, though an earlier run kept one with commits.
  readonly fresh?: boolean;
}

const parentsOf = (issues: readonly Issue[]) => [
  ...new Set(issues.flatMap(({ parent }) => (parent === null ? [] : [parent]))),
];

const issueJob = async ({
  issue,
  pull,
  spec,
  context,
}: {
  issue: Issue;
  pull: OpenPull | undefined;
  spec: Spec | null;
  context: PlanContext;
}) => {
  const { plan, stamp, paths, gh, git, records = async () => [], fresh = false } = context;
  const ref = {
    number: issue.number,
    title: issue.title,
    url: issue.url,
    areas: issue.areas,
    ...(issue.refactor === true ? { refactor: true } : {}),
  };
  if (pull === undefined) {
    const promptArgs = issuePromptArgs({ issue, spec });
    const job = buildJob({
      plan,
      brief: issue.planning === true ? PLAN_PROMPT : issuePromptFile(plan.repo),
      stamp,
      paths,
      issue: ref,
      labels: issue.labels,
      promptArgs,
    });
    const kept = fresh
      ? null
      : await keptRun({ git, records: await records(), repo: plan.repo, issue: issue.number });
    if (kept === null) {
      return job;
    }
    const earlier = earlierFrom(kept);
    return { ...job, branch: kept.branch, ...(earlier === undefined ? {} : { earlier }) };
  }
  const [facts, baseState] = await Promise.all([
    fetchPullContext({ gh, pull }),
    adoptBranch({ git, pull, records }).then(() => readBaseState({ git, branch: pull.branch })),
  ]);
  const pullContext = { ...facts, ...baseState };
  return buildJob({
    plan,
    brief: PULL_PROMPT,
    stamp,
    paths,
    issue: ref,
    labels: issue.labels,
    pull: { number: pull.number, url: pull.url, branch: pull.branch },
    promptArgs: pullPromptArgs({ issue, spec, context: pullContext }),
  });
};

const issueJobs = async ({
  issues,
  pulls,
  context,
}: {
  issues: readonly Issue[];
  pulls: readonly OpenPull[];
  context: PlanContext;
}) => {
  const { gh } = context;
  const specs = new Map(
    await Promise.all(
      parentsOf(issues).map(async (number) => [number, await fetchSpec({ gh, number })] as const),
    ),
  );
  return Promise.all(
    issues.map((issue) =>
      issueJob({
        issue,
        pull: pulls.find(({ issues: closes }) => closes.includes(issue.number)),
        spec: issue.parent === null ? null : (specs.get(issue.parent) ?? null),
        context,
      }),
    ),
  );
};

// With an explicit branch, as sandwright continue passes, the run stays on it: no adoption.
const pullsToAdopt = ({
  context,
  adoptAny,
  branch,
}: {
  context: PlanContext;
  adoptAny: boolean;
  branch: string | null;
}) => {
  if (branch !== null) {
    return Promise.resolve([]);
  }
  return (context.records ?? (async () => []))().then((records) =>
    fetchOpenPulls({
      gh: context.gh,
      adoptAny,
      prefixes: prefixesOf({ current: context.plan.settings.branchPrefix, records }),
    }),
  );
};

const planFreshJobs = async (input: {
  issues: readonly number[] | null;
  pulls: readonly number[] | null;
  adoptAny: boolean;
  branch: string | null;
  context: PlanContext;
}): Promise<readonly Job[]> => {
  const { context } = input;
  const { plan, stamp, paths, gh } = context;
  if (input.pulls !== null) {
    const pulls = await Promise.all(input.pulls.map((number) => fetchPull({ gh, number })));
    const numbers = pulls.flatMap(({ issues }) => issues.slice(0, 1));
    return issueJobs({
      issues: await fetchIssues({ gh, numbers, labels: plan.labels }),
      pulls,
      context,
    });
  }
  if (input.issues === null) {
    return plan.briefs.map((brief) => buildJob({ plan, brief, stamp, paths }));
  }
  const [issues, pulls] = await Promise.all([
    fetchIssues({ gh, numbers: input.issues, labels: plan.labels }),
    pullsToAdopt({ context, adoptAny: input.adoptAny, branch: input.branch }),
  ]);
  return issueJobs({ issues, pulls, context });
};

// An issue with an open pull request works on that pull request's branch. pulls adopts those
// named. With branch, the job works on that existing branch instead of a new one. Without a
// pull request, an issue continues the branch an earlier run kept, unless fresh.
export const planJobs = async ({
  issues,
  pulls = null,
  adoptAny = false,
  branch = null,
  ...context
}: PlanContext & {
  issues: readonly number[] | null;
  pulls?: readonly number[] | null;
  adoptAny?: boolean;
  branch?: string | null;
}): Promise<readonly Job[]> => {
  const jobs = await planFreshJobs({ issues, pulls, adoptAny, branch, context });
  return branch === null ? jobs : jobs.map((job) => ({ ...job, branch }));
};
