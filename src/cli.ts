import { execFile } from "node:child_process";
import { existsSync } from "node:fs";
import { homedir } from "node:os";
import { join } from "node:path";
import { prepareHost } from "#host-setup";
import { buildJob } from "#job";
import { parseRunArgs } from "#plan";
import { runPool } from "#pool";
import { createSandcastleRunner } from "#runners";
import { formatSummary } from "#summary";

const USAGE = "Usage: sandwright run <brief.md...> [--repo path] [--parallel 2] [--budget 1h] [--iterations 10] [--model id]";
const ENV_KEYS = ["CLAUDE_CODE_OAUTH_TOKEN", "ANTHROPIC_API_KEY", "GH_TOKEN"] as const;

const home = homedir();
const envFile = join(home, ".config", "sandwright", "env");
const paths = {
  skillsDir: process.env.SANDWRIGHT_SKILLS ?? join(home, "workspace", "agent-skills"),
  claudeHome: join(home, ".cache", "sandwright", "claude-home"),
  logsDir: join(home, ".local", "state", "sandwright", "logs"),
};

const stampNow = () => new Date().toISOString().slice(0, 16).replace(/[-:]/g, "").replace("T", "-");

const agentEnv = () => {
  if (existsSync(envFile)) {
    process.loadEnvFile(envFile);
  }
  const env = Object.fromEntries(ENV_KEYS.flatMap((key) => (process.env[key] ? [[key, process.env[key]!]] : [])));
  if (!env.CLAUDE_CODE_OAUTH_TOKEN && !env.ANTHROPIC_API_KEY) {
    throw new Error(`No agent login. Put CLAUDE_CODE_OAUTH_TOKEN (from \`claude setup-token\`) in ${envFile}`);
  }
  return env;
};

const notify = (message: string) => {
  execFile("osascript", ["-e", `display notification "${message}" with title "sandwright"`], () => {});
};

const main = async ([command, ...rest]: string[]) => {
  if (command !== "run") {
    console.error(USAGE);
    return 1;
  }
  const plan = parseRunArgs({ argv: rest, cwd: process.cwd() });
  const runner = createSandcastleRunner(agentEnv());
  await prepareHost({ home, repo: plan.repo, claudeHome: paths.claudeHome, logsDir: paths.logsDir });

  const stamp = stampNow();
  const jobs = plan.briefs.map((brief) => buildJob({ plan, brief, stamp, paths }));
  const controller = new AbortController();
  process.once("SIGINT", () => controller.abort(new Error("Stopped with Ctrl-C")));
  const signal = AbortSignal.any([controller.signal, AbortSignal.timeout(plan.budgetMs)]);

  for (const job of jobs) {
    console.log(`start  ${job.branch}  log: ${job.logPath}`);
  }
  const outcomes = await runPool({ items: jobs, limit: plan.parallel }, (job) => runner(job, signal));
  const reports = jobs.map((job, i) => ({ job, outcome: outcomes[i]! }));
  console.log(formatSummary(reports).join("\n"));

  const failed = reports.filter(({ outcome }) => outcome instanceof Error).length;
  notify(`${reports.length - failed} of ${reports.length} runs finished`);
  return failed > 0 ? 1 : 0;
};

main(process.argv.slice(2)).then(
  (code) => process.exit(code),
  (error: unknown) => {
    console.error(error instanceof Error ? error.message : error);
    process.exit(1);
  },
);
