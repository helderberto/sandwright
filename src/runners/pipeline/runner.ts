import { appendFile, readFile } from 'node:fs/promises';
import { agentNamed, type Agent } from '#/agents';
import {
  createRedact,
  type AgentName,
  HANDOFF_NOTE,
  redactHandoff,
  type Job,
  type Runner,
  type RunContext,
} from '#/shared';
import type { Sandbox } from '#/runners';
import { agentSettings } from './agent-settings.ts';
import { abortable } from './abortable.ts';
import { checkedAgentOptions } from './checked-agent.ts';
import { sessionSections } from './session-sections.ts';
import { asPlanLimit } from './claude-plan-limit.ts';
import { checkTurn, loadTurn, type Gates } from './gates.ts';
import { fillPrompt } from './fill-prompt.ts';
import { BLOCKED_SIGNAL, COMPLETE_SIGNAL } from './parse-blocked.ts';
import { PLAN_SIGNAL } from './parse-plan.ts';
import { passFrom } from './pass-from.ts';
import { withRunLogin, writeBackRunLogin } from './run-login.ts';
import { fetchMainOf, reviewOnMain } from './review-on-main.ts';
import { runWithChecks } from './run-with-checks.ts';
import { readHandoff } from './read-handoff.ts';
import { carriedEarlier } from './carried-earlier.ts';
import { DROP_NOTE_COMMAND } from './drop-note.ts';
import { stdout } from './stdout.ts';
import { jobLimit } from './context-watch.ts';
import { watchedPass } from './watched-pass.ts';
import { failFirstSteps } from './fail-first-steps.ts';
import { guardedInSandbox } from './guarded-in-sandbox.ts';

// Run in the sandbox, so the diff never leaves it except as a file and line.
const BRANCH_DIFF = 'git diff --no-ext-diff --no-textconv --no-color --unified=0';

// The brief's placeholders are filled on the host.
export const briefPrompt = async (job: Job) =>
  fillPrompt({ text: await readFile(job.brief, 'utf8'), args: job.promptArgs });

const NO_USAGE_LINE =
  '\nsandwright: the agent reports no context size, so contextLimit is skipped for this run\n';

const log = ({ job, text }: { job: Job; text: string }) => appendFile(job.logPath, text);

// One sandbox lives for the whole run: the agent's passes and the checks share it.
const runChecked = async ({
  job,
  sandbox,
  agent,
  context,
  secrets,
  gates,
}: {
  job: Job;
  sandbox: Sandbox;
  agent: Agent;
  context: RunContext;
  secrets: Readonly<Record<string, string>>;
  gates: Gates;
}) => {
  const { signal, trackPass, trackWait } = context;
  const task = await briefPrompt(job);
  // The limit is skipped for an agent that reports no usage: say so once per run.
  const skipped = new Set<'logged'>();
  const session = await sandbox.create({ job, secrets });
  try {
    const base = (await stdout(session.exec('git rev-parse HEAD'))).trim();
    const note = await stdout(session.exec(`cat '${HANDOFF_NOTE}' 2>/dev/null || true`));
    const earlier = carriedEarlier({ earlier: job.earlier, note });
    const masked = createRedact(Object.values(secrets));
    const settingsOf = (name: AgentName | undefined) =>
      checkedAgentOptions({
        agent: agentSettings(name === undefined ? job : { ...job, agent: name }),
        hook: { checks: job.checks, base, sections: sessionSections(job) },
      });
    const outcome = await runWithChecks({
      session: {
        turn: checkTurn({ gates, holder: job.branch, signal, trackWait }),
        run: async ({ prompt, maxIterations, agent: named, model: asked }) => {
          const passAgent = named === undefined ? agent : agentNamed(named);
          const limit = jobLimit({ limit: job.contextLimit, model: asked ?? job.model });
          await loadTurn({ gates, signal, trackWait });
          const head = (await stdout(session.exec('git rev-parse HEAD'))).trim();
          const pass = await watchedPass({
            agent: passAgent,
            limit,
            signal,
            run: async (watched) => {
              const result = await session.run({
                agent: passAgent,
                model: asked ?? job.model,
                settings: settingsOf(named),
                prompt,
                maxIterations,
                completionSignal: [COMPLETE_SIGNAL, BLOCKED_SIGNAL, PLAN_SIGNAL],
                signal: watched.signal,
                trackActivity: context.trackActivity,
                read: watched.read,
              });
              return passFrom(result);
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
        guarded: () =>
          abortable({
            signal,
            work: guardedInSandbox({ exec: (command) => session.exec(command), base }),
          }),
        review: (proposal) =>
          abortable({
            signal,
            work: reviewOnMain({
              sandbox: {
                exec: (command, execOptions) => session.exec(command, execOptions),
                fetchMain: fetchMainOf(job.repo),
              },
              run: {
                checks: job.checks,
                log: (text) => log({ job, text }),
                review: {
                  task,
                  base,
                  agent: agentNamed(job.reviewAgent ?? job.agent),
                  model: job.reviewModel,
                  proposal,
                  decision: job.decision,
                },
              },
            }),
          }),
        ...failFirstSteps({ job, session, base, signal, log: (text) => log({ job, text }) }),
      },
      run: {
        ...job,
        task,
        secrets: Object.values(secrets),
        failFirst: job.failFirst !== null,
        handoff: job.contextLimit !== undefined,
        ...(context.mainChanges === undefined ? {} : { mainChanges: context.mainChanges }),
        ...(context.overlaps === undefined ? {} : { overlaps: context.overlaps }),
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
      postReview: context.postReview,
    });
    const blockedHosts = session.network?.().blocked ?? [];
    return blockedHosts.length === 0 ? outcome : { ...outcome, blockedHosts };
  } finally {
    await writeBackRunLogin({ job, agent, session, log: (text) => log({ job, text }) });
    await session.close();
  }
};

// An agent stopped at its plan limit throws a PlanLimitError, so its run pauses instead of failing.
export const createRunner =
  ({
    sandbox,
    agent,
    secrets,
    gates,
  }: {
    sandbox: Sandbox;
    agent: Agent;
    secrets: Readonly<Record<string, string>>;
    gates: Gates;
  }): Runner =>
  (job, context) =>
    withRunLogin({
      job,
      agent,
      run: () => runChecked({ job, sandbox, agent, context, secrets, gates }),
    }).catch((error: unknown) => {
      throw asPlanLimit({ error, now: new Date() });
    });
