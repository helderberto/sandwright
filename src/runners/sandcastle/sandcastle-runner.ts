import { appendFile, readFile } from 'node:fs/promises';
import { claudeCode, createSandbox } from '@ai-hero/sandcastle';
import {
  createRedact,
  HANDOFF_NOTE,
  redactHandoff,
  type Job,
  type Runner,
  type RunContext,
  type SandboxKind,
} from '#/shared';
import { SANDBOX_PROVIDERS, sandboxEnv, toSandcastleOptions } from './sandcastle-options.ts';
import { abortable } from './abortable.ts';
import { checkedAgentOptions } from './checked-agent.ts';
import { sessionSections } from './session-sections.ts';
import { asPlanLimit } from './claude-plan-limit.ts';
import { repoEnvKeys } from './repo-env-keys.ts';
import { fillPrompt } from './fill-prompt.ts';
import { parseProposal } from './parse-proposal.ts';
import { runReviewer } from './reviewer.ts';
import { runWithChecks } from './run-with-checks.ts';
import { readHandoff } from './read-handoff.ts';
import { carriedEarlier } from './carried-earlier.ts';
import { DROP_NOTE_COMMAND } from './drop-note.ts';
import { stdout } from './stdout.ts';
import { streamLogging } from './stream-logging.ts';
import { lastContextSize, sumUsage } from './sum-usage.ts';
import { limitTokens } from './context-watch.ts';
import { watchedPass } from './watched-pass.ts';
import { testsOnBase } from './tests-on-base.ts';

// Run in the sandbox, so the diff never leaves it except as a file and line.
const BRANCH_DIFF = 'git diff --no-ext-diff --no-textconv --no-color --unified=0';

// Sandcastle may still run a prompt file's shell blocks, which a host can't know ahead.
export const briefPrompt = async (job: Job) =>
  fillPrompt({ text: await readFile(job.brief, 'utf8'), args: job.promptArgs });

const NO_USAGE_LINE =
  '\nsandwright: the agent reports no context size, so contextLimit is skipped for this run\n';

const log = ({ job, text }: { job: Job; text: string }) => appendFile(job.logPath, text);

// One sandbox lives for the whole run: the agent's passes and the checks share it.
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
  const limit =
    job.contextLimit === undefined
      ? null
      : limitTokens({ limit: job.contextLimit, model: job.model });
  // The limit is skipped for an agent that reports no usage: say so once per run.
  const skipped = new Set<'logged'>();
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
    const note = await stdout(session.exec(`cat '${HANDOFF_NOTE}' 2>/dev/null || true`));
    const earlier = carriedEarlier({ earlier: job.earlier, note });
    const masked = createRedact(secrets);
    const agent = claudeCode(
      job.model,
      checkedAgentOptions({
        agent: options.agent,
        hook: { checks: job.checks, base, sections: sessionSections(job) },
      }),
    );
    return await runWithChecks({
      session: {
        run: async ({ prompt, maxIterations }) => {
          const head = (await stdout(session.exec('git rev-parse HEAD'))).trim();
          const pass = await watchedPass({
            limit,
            signal,
            run: async (watched) => {
              const result = await session.run({
                agent,
                prompt,
                maxIterations,
                name: job.name,
                logging: streamLogging({
                  job,
                  trackActivity: context.trackActivity,
                  read: watched.read,
                }),
                idleTimeoutSeconds: options.run.idleTimeoutSeconds,
                signal: watched.signal,
              });
              return {
                iterations: result.iterations.length,
                commits: result.commits.length,
                completed: result.completionSignal !== undefined,
                usage: sumUsage(result.iterations),
                proposal: parseProposal(result.stdout),
                contextSize: lastContextSize(result.iterations),
              };
            },
            commits: async () =>
              Number(await stdout(session.exec(`git rev-list --count ${head}..HEAD`))),
          });
          if (limit !== null && pass.contextSize === null && !skipped.has('logged')) {
            skipped.add('logged');
            await log({ job, text: NO_USAGE_LINE });
          }
          return pass;
        },
        handoff: () => readHandoff({ exec: (command) => session.exec(command), base }),
        dropNote: async () => {
          const result = await session.exec(DROP_NOTE_COMMAND);
          if (result.exitCode !== 0) {
            throw new Error(`Could not drop the handoff note: ${result.stderr.trim()}`);
          }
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
      run: {
        ...job,
        task,
        secrets,
        failFirst: job.failFirst !== null,
        handoff: job.contextLimit !== undefined,
        ...(earlier === undefined ? {} : { earlier }),
      },
      trackPass,
      trackPassEnd: (end) =>
        context.trackPassEnd(
          end.handoff === undefined
            ? end
            : { ...end, handoff: redactHandoff({ handoff: end.handoff, redact: masked }) },
        ),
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
  return runChecked({ job, sandbox, context, secrets: Object.values(secrets) });
};

// An agent stopped at its plan limit throws a PlanLimitError, so its run pauses instead of failing.
export const createSandcastleRunner =
  (secrets: Readonly<Record<string, string>>): Runner =>
  (job, context) =>
    runJob({ job, context, secrets }).catch((error: unknown) => {
      throw asPlanLimit({ error, now: new Date() });
    });
