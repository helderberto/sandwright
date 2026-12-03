import { execFile } from 'node:child_process';
import { existsSync } from 'node:fs';
import { findBriefs, loadConfig, resolvePlan } from '#config';
import { prepareHost } from '#host-setup';
import { buildJob } from '#job';
import { parseRunArgs } from '#plan';
import { runPool } from '#pool';
import { createSandcastleRunner } from '#runners';
import { formatSummary } from '#summary';
import { ENV_KEYS, MACHINE_PATHS } from './constants.js';

const stampNow = () => new Date().toISOString().slice(0, 16).replace(/[-:]/g, '').replace('T', '-');

const agentEnv = () => {
  if (existsSync(MACHINE_PATHS.envFile)) {
    process.loadEnvFile(MACHINE_PATHS.envFile);
  }
  const env: Readonly<Record<string, string>> = Object.fromEntries(
    ENV_KEYS.flatMap((key) => {
      const value = process.env[key];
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
  const briefs = cli.briefs.length > 0 ? cli.briefs : await findBriefs(cli.repo);
  const plan = resolvePlan({ cli: { ...cli, briefs }, ...config });
  const runner = createSandcastleRunner(agentEnv());
  const paths = {
    skillsDir: config.machine.skillsDir ?? MACHINE_PATHS.defaultSkillsDir,
    claudeHome: MACHINE_PATHS.claudeHome,
    logsDir: MACHINE_PATHS.logsDir,
  };
  await prepareHost({
    home: MACHINE_PATHS.home,
    repo: plan.repo,
    claudeHome: paths.claudeHome,
    logsDir: paths.logsDir,
  });

  const stamp = stampNow();
  const jobs = plan.briefs.map((brief) => buildJob({ plan, brief, stamp, paths }));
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
  const reports = jobs.map((job, i) => ({ job, outcome: outcomes[i] ?? new Error('No outcome') }));
  console.log(formatSummary(reports).join('\n'));

  const failed = reports.filter(({ outcome }) => outcome instanceof Error).length;
  notify(`${reports.length - failed} of ${reports.length} runs finished`);
  return failed > 0 ? 1 : 0;
};
