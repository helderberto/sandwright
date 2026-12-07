import {
  findSecretInDiff,
  PASS_REASON,
  type Outcome,
  type PassReason,
  type TrackPass,
  type Usage,
} from '#/shared';
import {
  failedChecksPrompt,
  checksPrompt,
  SECRET_CHECK,
  type CheckFailure,
  type Failure,
} from './checks-prompt.ts';
import { addUsage } from './sum-usage.ts';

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
  // The diff of what the agent committed on its branch.
  readonly diff: () => Promise<string>;
}

const secretFound = async ({
  session,
  secrets,
}: {
  session: CheckSession;
  secrets: readonly string[];
}): Promise<Failure | null> => {
  const found = findSecretInDiff({ diff: await session.diff(), secrets });
  return found === null ? null : { command: SECRET_CHECK, ...found };
};

const commandFailed = ({ session, checks }: { session: CheckSession; checks: readonly string[] }) =>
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
  trackPass,
}: {
  session: CheckSession;
  trackPass: TrackPass;
  run: {
    task: string;
    checks: readonly string[];
    maxIterations: number;
    secrets: readonly string[];
  };
}): Promise<Outcome> => {
  const pass = async ({
    reason,
    prompt,
    left,
    commits,
    usage,
  }: {
    reason: PassReason;
    prompt: string;
    left: number;
    commits: number;
    usage: Usage | undefined;
  }): Promise<Outcome> => {
    const result = await trackPass({ reason, prompt }, () =>
      session.run({ prompt, maxIterations: left }),
    );
    const total = { commits: commits + result.commits, usage: addUsage(usage, result.usage) };
    if (!result.completed) {
      return { ...total, completed: false };
    }
    const failure =
      (await secretFound({ session, secrets: run.secrets })) ??
      (await commandFailed({ session, checks: run.checks }));
    if (failure === null) {
      return { ...total, completed: true };
    }
    const remaining = left - result.iterations;
    if (remaining < 1) {
      return { ...total, completed: false, failedCheck: failure.command };
    }
    return pass({
      reason: PASS_REASON.checkFailed,
      prompt: failedChecksPrompt({ task: run.task, checks: run.checks, failure }),
      left: remaining,
      ...total,
    });
  };
  return pass({
    reason: PASS_REASON.first,
    prompt: checksPrompt({ task: run.task, checks: run.checks }),
    left: run.maxIterations,
    commits: 0,
    usage: undefined,
  });
};
