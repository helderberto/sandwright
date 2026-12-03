import { execFile } from 'node:child_process';
import { existsSync, readFileSync } from 'node:fs';
import { parseEnv } from 'node:util';
import { checkCopyPaths, expandHome, findBriefs, loadConfig, resolvePlan } from '#config';
import { prepareHost } from '#host-setup';
import { createExec } from '#issues';
import { parseRunArgs } from '#plan';
import { runPool } from '#pool';
import { createSandcastleRunner } from '#runners';
import { formatSummary } from '#summary';
import { ENV_KEYS, MACHINE_PATHS, SEATBELT_TMPDIR } from './constants.ts';
import { planJobs } from './plan-jobs.ts';
import { publishReports } from './publish-reports.ts';

const stampNow = () => new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');

// Parsed, not loaded: a GH_TOKEN meant for the sandbox must not replace the host's gh login.
const envFile = () =>
  existsSync(MACHINE_PATHS.envFile) ? parseEnv(readFileSync(MACHINE_PATHS.envFile, 'utf8')) : {};

const agentEnv = () => {
  const file = envFile();
  const env: Readonly<Record<string, string>> = Object.fromEntries(
    ENV_KEYS.flatMap((key) => {
      const value = file[key] ?? process.env[key];
      return value ? [[key, value] as const] : [];
    }),
  );
  if (!env.CLAUDE_CODE_OAUTH_TOKEN && !env.ANTHROPIC_API_KEY) {
    throw new Error(
      `No agent login. Put CLAUDE_CODE_OAUTH_TOKEN (from \`claude setup-token\`) in ${MACHINE_PATHS.envFile}`,
    );
  }
  return env;
};

const notify = (message: string) => {
  execFile(
    'osascript',
    ['-e', `display notification "${message}" with title "sandwright"`],
    () => {},
  );
};

export const runCommand = async (argv: string[]) => {
  const cli = parseRunArgs({ argv, cwd: process.cwd() });
  const config = await loadConfig({ machinePath: MACHINE_PATHS.configFile, repo: cli.repo });
  const briefs =
    cli.issues !== null || cli.briefs.length > 0 ? cli.briefs : await findBriefs(cli.repo);
  const plan = resolvePlan({ cli: { ...cli, briefs }, ...config });
  await checkCopyPaths({ repo: plan.repo, paths: plan.copyToWorktree });
  const secrets = agentEnv();
  const runner = createSandcastleRunner(secrets);
  const paths = {
    skillsDir: expandHome({
      path: config.machine.skillsDir ?? MACHINE_PATHS.defaultSkillsDir,
      home: MACHINE_PATHS.home,
    }),
    claudeHome: MACHINE_PATHS.claudeHome,
    logsDir: MACHINE_PATHS.logsDir,
  };
  await prepareHost({
    home: MACHINE_PATHS.home,
    repo: plan.repo,
    claudeHome: paths.claudeHome,
    logsDir: paths.logsDir,
  });

  const tools = {
    gh: createExec({ bin: 'gh', cwd: plan.repo }),
    git: createExec({ bin: 'git', cwd: plan.repo }),
  };
  const jobs = await planJobs({ issues: cli.issues, plan, stamp: stampNow(), paths, gh: tools.gh });
  if (jobs.length === 0) {
    console.log('No open agent-ready issues with every blocker closed.');
    return 0;
  }
  if (plan.sandbox === 'seatbelt') {
    process.env.TMPDIR = SEATBELT_TMPDIR;
  }
  const controller = new AbortController();
  process.once('SIGINT', () => controller.abort(new Error('Stopped with Ctrl-C')));
  const signal =
    plan.budgetMs === null
      ? controller.signal
      : AbortSignal.any([controller.signal, AbortSignal.timeout(plan.budgetMs)]);

  for (const job of jobs) {
    console.log(`start  ${job.branch}  log: ${job.logPath}`);
  }
  const outcomes = await runPool({ items: jobs, limit: plan.parallel }, (job) =>
    runner(job, signal),
  );
  const reports = await publishReports({
    reports: jobs.map((job, i) => ({ job, outcome: outcomes[i] ?? new Error('No outcome') })),
    tools,
    secrets: Object.values(secrets),
  });
  console.log(formatSummary(reports).join('\n'));

  const failed = reports.filter(
    ({ outcome, pr }) => outcome instanceof Error || pr instanceof Error,
  ).length;
  notify(`${reports.length - failed} of ${reports.length} runs finished`);
  return failed > 0 ? 1 : 0;
};
