import { basename, extname, join } from 'node:path';
import type { Job, RunPlan, SetupPaths } from '#shared';

const slug = (brief: string) =>
  basename(brief, extname(brief))
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const branchFor = ({ brief, stamp }: { brief: string; stamp: string }) =>
  `sandwright/${slug(brief)}-${stamp}`;

export const buildJob = (input: {
  plan: RunPlan;
  brief: string;
  stamp: string;
  paths: SetupPaths;
}): Job => {
  const name = slug(input.brief);
  return {
    name,
    repo: input.plan.repo,
    brief: input.brief,
    branch: branchFor(input),
    model: input.plan.model,
    maxIterations: input.plan.maxIterations,
    logPath: join(input.paths.logsDir, `${name}-${input.stamp}.log`),
    skillsDir: input.paths.skillsDir,
    claudeHome: input.paths.claudeHome,
    setup: input.plan.setup,
    sandbox: input.plan.sandbox,
  };
};
