import type { CliArgs, RunPlan } from '#shared';
import { BUILT_IN_DEFAULTS } from './constants.js';
import type { LoadedConfig } from './types.js';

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
  copyToWorktree: project.copyToWorktree,
  env: project.env,
});
