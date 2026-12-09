import { loadConfig, resolvePlan } from '#/config';
import { createExec, createHostGit } from '#/exec';
import { batchStamp } from '#/job';
import { createSandcastleAsker } from '#/runners';
import { parseTriageArgs, triageJson } from '#/triage';
import { enterSandboxEnv, prepareAgents } from './agent-setup.ts';
import { MACHINE_PATHS } from './constants.ts';
import { triagePass } from './triage-pass.ts';

export const triageCommand = async (argv: string[]) => {
  const args = parseTriageArgs({ argv, cwd: process.cwd() });
  const config = await loadConfig({ machinePath: MACHINE_PATHS.configFile, repo: args.repo });
  const cli = {
    briefs: [],
    repo: args.repo,
    overrides: {},
    issues: [],
    keepAwake: null,
    branch: null,
    triage: true,
    pulls: null,
    adoptAny: false,
    fresh: false,
    ignoreBlockers: false,
    skipPreflight: false,
    watch: false,
    pollMs: null,
    dailyBudgetMs: null,
  };
  const plan = resolvePlan({ cli, ...config });
  const { secrets, paths } = await prepareAgents({ plan, machine: config.machine });
  enterSandboxEnv(plan);
  const controller = new AbortController();
  process.once('SIGINT', () => controller.abort(new Error('Stopped with Ctrl-C')));
  const results = await triagePass({
    setup: { plan, paths, asker: createSandcastleAsker(secrets), signal: controller.signal },
    tools: {
      gh: createExec({ bin: 'gh', cwd: plan.repo }),
      git: createHostGit(plan.repo),
      // With --json, the per-issue lines go to stderr, so stdout parses.
      log: args.json ? console.error : console.log,
    },
    options: {
      trustedAuthors: config.project.triage.trustedAuthors,
      labels: plan.labels,
      dryRun: args.dryRun,
      stamp: batchStamp(new Date()),
    },
  });
  if (args.json) {
    console.log(triageJson({ results, dryRun: args.dryRun }));
    return 0;
  }
  if (results.length === 0) {
    console.log('No open issues waiting for triage.');
  }
  if (args.dryRun) {
    console.log('Dry run: nothing changed on GitHub.');
  }
  return 0;
};
