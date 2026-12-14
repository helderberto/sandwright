import { basename, extname, join } from 'node:path';
import { choose, escalationOf, routeFor } from '#/routes';
import { type IssueRef, type Job, type PullRef, type RunPlan, type SetupPaths } from '#/shared';
import { NO_PUSH_GIT_ENV } from './constants.ts';

const slug = (text: string) =>
  text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

export const briefName = (brief: string) => slug(basename(brief, extname(brief)));

const nameFor = ({ brief, issue }: { brief: string; issue: IssueRef | null }) =>
  issue === null ? slug(basename(brief, extname(brief))) : slug(`${issue.number} ${issue.title}`);

// Names a batch, and with it each of its branches, by the minute it started.
export const batchStamp = (date: Date) =>
  date.toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');

export const branchFor = ({
  prefix,
  name,
  stamp,
}: {
  prefix: string;
  name: string;
  stamp: string;
}) => `${prefix}${name}-${stamp}`;

export const buildJob = (input: {
  plan: RunPlan;
  brief: string;
  stamp: string;
  paths: SetupPaths;
  issue?: IssueRef;
  // The issue's label names, which the plan's routes match.
  labels?: readonly string[];
  pull?: PullRef;
  // A scheduled brief: its run opens a labelled pull request, and adds no tests to fail first.
  chore?: boolean;
  promptArgs?: Readonly<Record<string, string>>;
}): Job => {
  const issue = input.issue ?? null;
  const name = nameFor({ brief: input.brief, issue });
  const { routes, escalate } = input.plan.settings;
  const route = routeFor({ routes, labels: input.labels ?? [] });
  const chosen = choose({ choice: route ?? {}, from: input.plan });
  const steps = escalationOf({ escalate, from: chosen });
  return {
    name,
    repo: input.plan.repo,
    brief: input.brief,
    branch:
      input.pull?.branch ??
      branchFor({ prefix: input.plan.settings.branchPrefix, name, stamp: input.stamp }),
    branchPrefix: input.plan.settings.branchPrefix,
    agent: chosen.agent,
    model: chosen.model,
    ...(steps.length === 0 ? {} : { escalate: steps }),
    maxIterations: input.plan.maxIterations,
    logPath: join(input.paths.logsDir, `${name}-${input.stamp}.log`),
    skillsDir: input.paths.skillsDir,
    claudeHome: input.paths.claudeHome,
    ...(input.paths.home === undefined ? {} : { loginHome: input.paths.home }),
    toolchainMounts: input.paths.toolchain.mounts,
    ...(input.plan.stacks === undefined ? {} : { stacks: input.plan.stacks }),
    setup: input.plan.setup,
    beforeRun: input.plan.beforeRun,
    afterRun: input.plan.afterRun,
    checks: input.plan.checks,
    copyToWorktree: input.plan.copyToWorktree,
    env: { ...input.plan.env, ...input.paths.toolchain.env, ...NO_PUSH_GIT_ENV },
    sandbox: input.plan.sandbox,
    network: input.plan.settings.network,
    agentLimits: input.plan.settings.agent,
    ...(input.plan.hostPorts === undefined ? {} : { hostPorts: input.plan.hostPorts }),
    ...(input.plan.settings.sandbox.mach.register.length === 0 &&
    input.plan.settings.sandbox.mach.lookup.length === 0
      ? {}
      : { mach: input.plan.settings.sandbox.mach }),
    ...(input.plan.settings.sandbox.iokit.length === 0
      ? {}
      : { iokit: input.plan.settings.sandbox.iokit }),
    ...(input.plan.droppedIokit === undefined ? {} : { droppedIokit: input.plan.droppedIokit }),
    ...(input.plan.vm === true ? { vm: true } : {}),
    ...(input.plan.droppedVm === true ? { droppedVm: true } : {}),
    ...(input.plan.droppedHostPorts === undefined
      ? {}
      : { droppedHostPorts: input.plan.droppedHostPorts }),
    ...(input.plan.droppedMach === undefined ? {} : { droppedMach: input.plan.droppedMach }),
    ...(input.plan.droppedNetworkHosts === undefined
      ? {}
      : { droppedNetworkHosts: input.plan.droppedNetworkHosts }),
    ...(input.plan.droppedNetworkMode === true ? { droppedNetworkMode: true } : {}),
    promptArgs: input.promptArgs ?? {},
    issue,
    ...(input.chore === true ? { chore: name } : {}),
    pull: input.pull ?? null,
    review: input.plan.review,
    reviewAgent: input.plan.reviewAgent ?? input.plan.agent,
    reviewModel: input.plan.reviewModel ?? input.plan.model,
    failFirst: issue?.refactor === true || input.chore === true ? null : input.plan.failFirst,
    ...(input.plan.evidence === undefined ? {} : { evidence: input.plan.evidence }),
    ...(input.plan.contextLimit === undefined ? {} : { contextLimit: input.plan.contextLimit }),
    ...(input.plan.cpuQuota === undefined ? {} : { cpuQuota: input.plan.cpuQuota }),
    ...(input.plan.memoryMb === undefined ? {} : { memoryMb: input.plan.memoryMb }),
  };
};
