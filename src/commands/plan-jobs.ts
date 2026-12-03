import {
  fetchIssues,
  fetchSpec,
  issuePromptArgs,
  issuePromptFile,
  type Exec,
  type Issue,
} from '#/issues';
import { buildJob } from '#/job';
import type { Job, RunPlan, SetupPaths } from '#/shared';

const parentsOf = (issues: readonly Issue[]) => [
  ...new Set(issues.flatMap(({ parent }) => (parent === null ? [] : [parent]))),
];

export const planJobs = async (input: {
  issues: readonly number[] | null;
  plan: RunPlan;
  stamp: string;
  paths: SetupPaths;
  gh: Exec;
}): Promise<readonly Job[]> => {
  const { plan, stamp, paths, gh } = input;
  if (input.issues === null) {
    return plan.briefs.map((brief) => buildJob({ plan, brief, stamp, paths }));
  }
  const issues = await fetchIssues({ gh, numbers: input.issues });
  const specs = new Map(
    await Promise.all(
      parentsOf(issues).map(async (number) => [number, await fetchSpec({ gh, number })] as const),
    ),
  );
  const brief = issuePromptFile(plan.repo);
  return issues.map((issue) =>
    buildJob({
      plan,
      brief,
      stamp,
      paths,
      issue: { number: issue.number, title: issue.title },
      promptArgs: issuePromptArgs({
        issue,
        spec: issue.parent === null ? null : (specs.get(issue.parent) ?? null),
      }),
    }),
  );
};
