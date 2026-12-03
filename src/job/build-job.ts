import { basename, extname, join } from 'node:path';
import type { IssueRef, Job, RunPlan, SetupPaths } from '#/shared';
import { NO_PUSH_GIT_ENV } from './constants.ts';

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

const nameFor = ({ brief, issue }: { brief: string; issue: IssueRef | null }) =>
  issue === null ? slug(basename(brief, extname(brief))) : slug(`${issue.number} ${issue.title}`);

export const branchFor = ({ name, stamp }: { name: string; stamp: string }) =>
  `sandwright/${name}-${stamp}`;

export const buildJob = (input: {
  plan: RunPlan;
  brief: string;
  stamp: string;
  paths: SetupPaths;
  issue?: IssueRef;
  promptArgs?: Readonly<Record<string, string>>;
}): Job => {
  const issue = input.issue ?? null;
  const name = nameFor({ brief: input.brief, issue });
  return {
    name,
    repo: input.plan.repo,
    brief: input.brief,
    branch: branchFor({ name, stamp: input.stamp }),
    model: input.plan.model,
    maxIterations: input.plan.maxIterations,
    logPath: join(input.paths.logsDir, `${name}-${input.stamp}.log`),
    skillsDir: input.paths.skillsDir,
    claudeHome: input.paths.claudeHome,
    toolchainMounts: input.paths.toolchain.mounts,
    setup: input.plan.setup,
    copyToWorktree: input.plan.copyToWorktree,
    env: { ...input.plan.env, ...input.paths.toolchain.env, ...NO_PUSH_GIT_ENV },
    sandbox: input.plan.sandbox,
    promptArgs: input.promptArgs ?? {},
    issue,
  };
};
