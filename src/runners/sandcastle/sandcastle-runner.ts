import { appendFile, readFile } from 'node:fs/promises';
import { claudeCode, createSandbox, run } from '@ai-hero/sandcastle';
import { PASS_REASON, type Job, type Runner, type RunContext, type SandboxKind } from '#/shared';
import { SANDBOX_PROVIDERS, sandboxEnv, toSandcastleOptions } from './sandcastle-options.ts';
import { abortable } from './abortable.ts';
import { checkedAgentOptions } from './checked-agent.ts';
import { asPlanLimit } from './claude-plan-limit.ts';
import { repoEnvKeys } from './repo-env-keys.ts';
import { fillPrompt } from './fill-prompt.ts';
import { parseProposal } from './parse-proposal.ts';
import { runReviewer } from './reviewer.ts';
import { runWithChecks } from './run-with-checks.ts';
import { stdout } from './stdout.ts';
import { streamLogging } from './stream-logging.ts';
import { sumUsage } from './sum-usage.ts';
import { testsOnBase } from './tests-on-base.ts';

// Run in the sandbox, so the diff never leaves it except as a file and line.
const BRANCH_DIFF = 'git diff --no-ext-diff --no-textconv --no-color --unified=0';

// Sandcastle may still run a prompt file's shell blocks, which a host can't know ahead.
export const briefPrompt = async (job: Job) =>
  fillPrompt({ text: await readFile(job.brief, 'utf8'), args: job.promptArgs });

const log = ({ job, text }: { job: Job; text: string }) => appendFile(job.logPath, text);

// With checks, one sandbox lives for the whole run: the agent's passes and the checks share it.
const runChecked = async ({
  job,
  sandbox,
  context,
  secrets,
}: {
  job: Job;
  sandbox: ReturnType<(typeof SANDBOX_PROVIDERS)[SandboxKind]>;
  context: RunContext;
  secrets: readonly string[];
}) => {
  const { signal, trackPass } = context;
  const options = toSandcastleOptions(job);
  const task = await briefPrompt(job);
  const session = await createSandbox({
    branch: job.branch,
    cwd: job.repo,
    sandbox,
    hooks: options.run.hooks,
    copyToWorktree: options.run.copyToWorktree,
    timeouts: options.run.timeouts,
  });
  try {
    const base = (await stdout(session.exec('git rev-parse HEAD'))).trim();
    const agent = claudeCode(
      job.model,
      checkedAgentOptions({ agent: options.agent, hook: { checks: job.checks, base } }),
    );
    return await runWithChecks({
      session: {
        run: async ({ prompt, maxIterations }) => {
          const result = await session.run({
            agent,
            prompt,
            maxIterations,
            name: job.name,
            logging: streamLogging({ job, trackActivity: context.trackActivity }),
            idleTimeoutSeconds: options.run.idleTimeoutSeconds,
            signal,
          });
          return {
            iterations: result.iterations.length,
            commits: result.commits.length,
            completed: result.completionSignal !== undefined,
            usage: sumUsage(result.iterations),
            proposal: parseProposal(result.stdout),
          };
        },
        exec: async (command) => {
          await context.trackCheck({
            command,
            number: job.checks.indexOf(command) + 1,
            total: job.checks.length,
          });
          await log({ job, text: `\nsandwright: check: ${command}\n` });
          const result = await abortable({ signal, work: session.exec(command) });
          const output = `${result.stdout}${result.stderr}`;
          await log({ job, text: `${output}\nsandwright: exit ${result.exitCode}: ${command}\n` });
          return { exitCode: result.exitCode, output };
        },
        diff: () =>
          abortable({ signal, work: stdout(session.exec(`${BRANCH_DIFF} ${base} HEAD`)) }),
        review: (proposal) =>
          abortable({
            signal,
            work: runReviewer({
              exec: (command, execOptions) => session.exec(command, execOptions),
              log: (text) => log({ job, text }),
              review: { task, base, model: job.reviewModel, proposal },
            }),
          }),
        failFirst: () =>
          job.failFirst === null
            ? Promise.resolve([])
            : abortable({
                signal,
                work: testsOnBase({
                  exec: (command) => session.exec(command),
                  log: (text) => log({ job, text }),
                  run: { base, failFirst: job.failFirst },
                }),
              }),
      },
      run: { ...job, task, secrets, failFirst: job.failFirst !== null },
      trackPass,
      trackReview: context.trackReview,
    });
  } finally {
    await session.close();
  }
};

const runJob = async ({
  job,
  context,
  secrets,
}: {
  job: Job;
  context: RunContext;
  secrets: Readonly<Record<string, string>>;
}) => {
  const options = toSandcastleOptions(job);
  const sandbox = SANDBOX_PROVIDERS[job.sandbox]({
    env: sandboxEnv({ job, secrets, blanked: repoEnvKeys(job.repo) }),
    mounts: options.mounts,
  });
  if (job.checks.length > 0 || job.review) {
    return runChecked({ job, sandbox, context, secrets: Object.values(secrets) });
  }
  const prompt = await briefPrompt(job);
  const result = await context.trackPass({ reason: PASS_REASON.first, prompt }, () =>
    run({
      ...options.run,
      agent: claudeCode(job.model, options.agent),
      logging: streamLogging({ job, trackActivity: context.trackActivity }),
      sandbox,
      signal: context.signal,
    }),
  );
  return {
    commits: result.commits.length,
    completed: result.completionSignal !== undefined,
    usage: sumUsage(result.iterations),
  };
};

// An agent stopped at its plan limit throws a PlanLimitError, so its run pauses instead of failing.
export const createSandcastleRunner =
  (secrets: Readonly<Record<string, string>>): Runner =>
  (job, context) =>
    runJob({ job, context, secrets }).catch((error: unknown) => {
      throw asPlanLimit({ error, now: new Date() });
    });
