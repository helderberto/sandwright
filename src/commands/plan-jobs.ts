import type { Exec } from '#/exec';
import {
  fetchIssues,
  fetchOpenPulls,
  fetchPull,
  fetchPullContext,
  fetchSpec,
  issuePromptArgs,
  issuePromptFile,
  PULL_PROMPT,
  pullPromptArgs,
  type Issue,
  type OpenPull,
  type Spec,
} from '#/issues';
import { buildJob } from '#/job';
import { readBaseState } from '#/merge';
import type { Job, RunPlan, SetupPaths } from '#/shared';

interface PlanContext {
  readonly plan: RunPlan;
  readonly stamp: string;
  readonly paths: SetupPaths;
  readonly gh: Exec;
  readonly git: Exec;
}

const parentsOf = (issues: readonly Issue[]) => [
  ...new Set(issues.flatMap(({ parent }) => (parent === null ? [] : [parent]))),
];

const message = (error: unknown) => (error instanceof Error ? error.message : String(error));

// The run works on the pull request's own branch, so the host needs it locally first.
const fetchBranch = async ({ git, pull }: { git: Exec; pull: OpenPull }) => {
  try {
    await git(['fetch', 'origin', `${pull.branch}:${pull.branch}`]);
  } catch (error) {
    throw new Error(
      `Can't adopt PR #${pull.number}: fetching ${pull.branch} failed: ${message(error)}`,
      { cause: error },
    );
  }
};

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
  const { plan, stamp, paths, gh, git } = context;
  const ref = {
    number: issue.number,
    title: issue.title,
    url: issue.url,
    areas: issue.areas,
    ...(issue.refactor === true ? { refactor: true } : {}),
  };
  if (pull === undefined) {
    const promptArgs = issuePromptArgs({ issue, spec });
    return buildJob({
      plan,
      brief: issuePromptFile(plan.repo),
      stamp,
      paths,
      issue: ref,
      promptArgs,
    });
  }
  const [facts, baseState] = await Promise.all([
    fetchPullContext({ gh, pull }),
    fetchBranch({ git, pull }).then(() => readBaseState({ git, branch: pull.branch })),
  ]);
  const pullContext = { ...facts, ...baseState };
  return buildJob({
    plan,
    brief: PULL_PROMPT,
    stamp,
    paths,
    issue: ref,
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
}) => (branch === null ? fetchOpenPulls({ gh: context.gh, adoptAny }) : Promise.resolve([]));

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
    return issueJobs({ issues: await fetchIssues({ gh, numbers }), pulls, context });
  }
  if (input.issues === null) {
    return plan.briefs.map((brief) => buildJob({ plan, brief, stamp, paths }));
  }
  const [issues, pulls] = await Promise.all([
    fetchIssues({ gh, numbers: input.issues }),
    pullsToAdopt({ context, adoptAny: input.adoptAny, branch: input.branch }),
  ]);
  return issueJobs({ issues, pulls, context });
};

// An issue with an open pull request works on that pull request's branch. pulls adopts those
// named. With branch, the job works on that existing branch instead of a new one.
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
