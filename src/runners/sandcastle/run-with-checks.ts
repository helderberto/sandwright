import type { Outcome, Usage } from '#/shared';
import { addUsage } from './sum-usage.ts';

// How much of a failed check's output the agent's next pass gets.
const OUTPUT_LINES = 120;

export interface CheckFailure {
  readonly command: string;
  readonly exitCode: number;
  readonly output: string;
}

export interface Pass {
  readonly iterations: number;
  readonly commits: number;
  readonly completed: boolean;
  readonly usage?: Usage;
}

// The part of a sandbox the loop needs: an agent pass, and a command run in the same sandbox.
export interface CheckSession {
  readonly run: (input: { prompt: string; maxIterations: number }) => Promise<Pass>;
  readonly exec: (command: string) => Promise<{ exitCode: number; output: string }>;
}

const list = (checks: readonly string[]) => checks.map((command) => `- \`${command}\``).join('\n');

// Sandcastle fills {{KEY}} placeholders in a prompt: output from a check must not be filled in.
const inert = (text: string) => text.replaceAll('{{', '{ {').replaceAll('}}', '} }');

const tail = (output: string) => output.trimEnd().split('\n').slice(-OUTPUT_LINES).join('\n');

export const checksPrompt = ({ task, checks }: { task: string; checks: readonly string[] }) =>
  [
    task.trimEnd(),
    '',
    '---',
    '',
    '## Checks',
    '',
    'When you print the completion signal, sandwright runs these in your sandbox, in order.',
    'If one fails, you get its output and another pass:',
    '',
    list(checks),
    '',
    "So don't run the full set yourself. Before you finish, run only what covers your change:",
    'the tests next to the files you touched, and typecheck or lint for those files',
    'when the project offers a way to scope them.',
    '',
    'Run a long command in the foreground, with its output.',
    'Never wait on a background command without printing progress.',
    '',
  ].join('\n');

export const failedChecksPrompt = ({
  task,
  checks,
  failure,
}: {
  task: string;
  checks: readonly string[];
  failure: CheckFailure;
}) =>
  [
    checksPrompt({ task, checks }).trimEnd(),
    '',
    '## A check failed',
    '',
    'You printed the completion signal, then sandwright ran the checks in your sandbox.',
    `\`${failure.command}\` exited with ${failure.exitCode}. The end of its output:`,
    '',
    '```text',
    inert(tail(failure.output)),
    '```',
    '',
    "Fix the cause. Don't skip, weaken or delete tests, rules or checks to make them pass.",
    `Commit, rerun \`${failure.command}\`, and print the completion signal only when it passes.`,
    'sandwright runs every check again after that.',
    '',
  ].join('\n');

const firstFailure = ({ session, checks }: { session: CheckSession; checks: readonly string[] }) =>
  checks.reduce<Promise<CheckFailure | null>>(async (previous, command) => {
    const found = await previous;
    if (found !== null) {
      return found;
    }
    const { exitCode, output } = await session.exec(command);
    return exitCode === 0 ? null : { command, exitCode, output };
  }, Promise.resolve(null));

export const runWithChecks = ({
  session,
  run,
}: {
  session: CheckSession;
  run: { task: string; checks: readonly string[]; maxIterations: number };
}): Promise<Outcome> => {
  const pass = async ({
    prompt,
    left,
    commits,
    usage,
  }: {
    prompt: string;
    left: number;
    commits: number;
    usage: Usage | undefined;
  }): Promise<Outcome> => {
    const result = await session.run({ prompt, maxIterations: left });
    const total = { commits: commits + result.commits, usage: addUsage(usage, result.usage) };
    if (!result.completed) {
      return { ...total, completed: false };
    }
    const failure = await firstFailure({ session, checks: run.checks });
    if (failure === null) {
      return { ...total, completed: true };
    }
    const remaining = left - result.iterations;
    if (remaining < 1) {
      return { ...total, completed: false, failedCheck: failure.command };
    }
    return pass({
      prompt: failedChecksPrompt({ task: run.task, checks: run.checks, failure }),
      left: remaining,
      ...total,
    });
  };
  return pass({
    prompt: checksPrompt({ task: run.task, checks: run.checks }),
    left: run.maxIterations,
    commits: 0,
    usage: undefined,
  });
};
