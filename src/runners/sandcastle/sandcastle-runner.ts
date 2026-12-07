import { appendFile, readFile } from 'node:fs/promises';
import { claudeCode, createSandbox, run } from '@ai-hero/sandcastle';
import { bwrap } from '@ai-hero/sandcastle/sandboxes/bwrap';
import { seatbelt } from '@ai-hero/sandcastle/sandboxes/seatbelt';
import { PASS_REASON, type Job, type Runner, type RunContext, type SandboxKind } from '#/shared';
import { asPlanLimit } from './claude-plan-limit.ts';
import { repoEnvKeys } from './repo-env-keys.ts';
import { fillPrompt } from './fill-prompt.ts';
import { lintHookSettings } from './lint-hook.ts';
import { runWithChecks } from './run-with-checks.ts';
import { streamLogging } from './stream-logging.ts';
import { sumUsage } from './sum-usage.ts';

export const SANDBOX_PROVIDERS = { seatbelt, bwrap } as const satisfies Record<
  SandboxKind,
  unknown
>;

const MINUTE_IN_SECONDS = 60;
const MINUTE_IN_MS = MINUTE_IN_SECONDS * 1000;

// Lets code and tests tell they run inside a sandwright run, where the sandbox blocks some host access.
export const SANDBOX_MARKER = 'SANDWRIGHT_SANDBOX';

const SETUP_TIMEOUT_MS = 10 * MINUTE_IN_MS;
// An agent waiting on a full test suite prints nothing until it ends.
const IDLE_TIMEOUT_SECONDS = 30 * MINUTE_IN_SECONDS;
// A monorepo's node_modules can take minutes to copy while other runs work.
const COPY_TIMEOUT_MS = 10 * MINUTE_IN_MS;

const setupHook = (setup: readonly string[]) => {
  if (setup.length === 0) {
    return [];
  }
  return [{ command: setup.join(' && '), timeoutMs: SETUP_TIMEOUT_MS }];
};

const readonlyMount = (path: string) => ({ hostPath: path, sandboxPath: path, readonly: true });

export const toSandcastleOptions = (job: Job) => ({
  run: {
    cwd: job.repo,
    promptFile: job.brief,
    promptArgs: job.promptArgs,
    // Sandcastle types the list as mutable; a copy keeps the job readonly.
    copyToWorktree: [...job.copyToWorktree],
    maxIterations: job.maxIterations,
    name: job.name,
    branchStrategy: { type: 'branch' as const, branch: job.branch },
    logging: { type: 'file' as const, path: job.logPath },
    idleTimeoutSeconds: IDLE_TIMEOUT_SECONDS,
    timeouts: { copyToWorktreeMs: COPY_TIMEOUT_MS },
    hooks: {
      sandbox: {
        onSandboxReady: [
          { command: `cp -R '${job.claudeHome}/.' "$HOME/"` },
          ...setupHook(job.setup),
        ],
      },
    },
  },
  agent: {
    extraArgs: job.skillsDir === null ? [] : ['--plugin-dir', job.skillsDir],
    config: { permissions: { deny: ['Bash(git push:*)'] }, ...lintHookSettings(job.checks) },
  },
  mounts: [
    ...(job.skillsDir === null ? [] : [job.skillsDir]),
    job.claudeHome,
    ...job.toolchainMounts,
  ].map(readonlyMount),
});

export const sandboxEnv = ({
  job,
  secrets,
  blanked,
}: {
  job: Job;
  secrets: Readonly<Record<string, string>>;
  blanked: readonly string[];
}) => ({
  ...Object.fromEntries(blanked.map((key) => [key, ''])),
  ...job.env,
  ...secrets,
  [SANDBOX_MARKER]: '1',
});

// Rejects as soon as the signal aborts, so sandwright stop and the budget also end a check.
const abortable = <T>({ signal, work }: { signal: AbortSignal; work: Promise<T> }) =>
  new Promise<T>((resolve, reject) => {
    const onAbort = () => reject(signal.reason as Error);
    if (signal.aborted) {
      onAbort();
      return;
    }
    signal.addEventListener('abort', onAbort, { once: true });
    work.then(resolve, reject).finally(() => signal.removeEventListener('abort', onAbort));
  });

// Run in the sandbox, so the diff never leaves it except as a file and line.
const BRANCH_DIFF = 'git diff --no-ext-diff --no-textconv --no-color --unified=0';

const stdout = async (result: Promise<{ exitCode: number; stdout: string; stderr: string }>) => {
  const { exitCode, stdout: out, stderr } = await result;
  if (exitCode !== 0) {
    throw new Error(stderr.trim());
  }
  return out;
};

// Sandcastle may still run a prompt file's shell blocks, which a host can't know ahead.
const briefPrompt = async (job: Job) =>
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
  const agent = claudeCode(job.model, options.agent);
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
      },
      run: { task, checks: job.checks, maxIterations: job.maxIterations, secrets },
      trackPass,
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
  if (job.checks.length > 0) {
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
