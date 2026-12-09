import type { CliArgs, RunPlan } from '#/shared';
import { BUILT_IN_DEFAULTS } from './constants.ts';
import type { LoadedConfig } from './types.ts';

export const resolvePlan = ({
  cli,
  machine,
  project,
}: { cli: CliArgs } & LoadedConfig): RunPlan => ({
  ...BUILT_IN_DEFAULTS,
  ...machine.defaults,
  ...project.defaults,
  ...cli.overrides,
  briefs: cli.briefs,
  repo: cli.repo,
  setup: project.setup,
  beforeRun: project.beforeRun,
  afterRun: project.afterRun,
  checks: project.checks ?? [],
  copyToWorktree: project.copyToWorktree,
  env: project.env,
  failFirst:
    project.failFirst && project.testCommand !== null
      ? { testFiles: project.testFiles, testCommand: project.testCommand }
      : null,
});
