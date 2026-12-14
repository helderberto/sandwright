import { refusalOf } from '#/guards';
import { findSecretInDiff, type FailFirstResult, type FlakyTest } from '#/shared';
import {
  GUARD_CHECK,
  SECRET_CHECK,
  FAIL_FIRST_CHECK,
  type CheckFailure,
  type Failure,
} from './checks-prompt.ts';
import type { GuardedChange } from '#/merge';
import { noCommands } from './flaky-found.ts';
import type { CheckSession, ChecksRun, TestOnBase } from './types.ts';

const subjectOf = ({ kind, file }: GuardedChange) =>
  kind === 'script' ? `the \`${file}\` script` : `\`${file}\``;

// A pass that changes a guarded path is refused, as the edit hook refuses the same edit.
export const guardedFound = async (session: CheckSession): Promise<Failure | null> => {
  const change = await session.guarded();
  return change === null
    ? null
    : { command: GUARD_CHECK, subject: subjectOf(change), refusal: refusalOf(change) };
};

export const secretFound = async ({
  session,
  secrets,
}: {
  session: CheckSession;
  secrets: readonly string[];
}): Promise<Failure | null> => {
  const found = findSecretInDiff({ diff: await session.diff(), secrets });
  return found === null ? null : { command: SECRET_CHECK, ...found };
};

interface Found {
  readonly failure: CheckFailure | null;
  // Tests that failed a check but aren't the branch's doing. That check counts as passed.
  readonly flaky: readonly FlakyTest[];
}

export const commandFailed = ({
  session,
  checks,
}: {
  session: CheckSession;
  checks: readonly string[];
}) =>
  checks.reduce<Promise<Found>>(
    async (previous, command) => {
      const found = await previous;
      if (found.failure !== null) {
        return found;
      }
      const { exitCode, output } = await session.exec(command);
      if (exitCode === 0) {
        return found;
      }
      const failure = { command, exitCode, output };
      const flaky = await session.flaky(failure);
      return flaky === null
        ? { ...found, failure }
        : { ...found, flaky: [...found.flaky, ...flaky] };
    },
    Promise.resolve({ failure: null, flaky: [] }),
  );

export const failFirstResult = (tests: readonly TestOnBase[]): FailFirstResult | null =>
  tests.length === 0
    ? null
    : { failed: tests.filter(({ failed }) => failed).length, total: tests.length };

export const notFailingFirst = ({
  tests,
  result,
}: {
  tests: readonly TestOnBase[];
  result: FailFirstResult | null;
}): Failure | null =>
  result?.failed === 0
    ? {
        command: FAIL_FIRST_CHECK,
        passing: tests.filter(({ unloadable }) => unloadable !== true).map(({ file }) => file),
        unloadable: tests.filter(({ unloadable }) => unloadable === true).map(({ file }) => file),
      }
    : null;

// What the pass's checks find once the agent says it is done: a guard, a secret or a failing command,
// then the new tests on the default branch's code when nothing failed and the run asks for it.
export const findFailure = async ({
  session,
  run,
}: {
  session: CheckSession;
  run: Pick<ChecksRun, 'secrets' | 'checks' | 'failFirst'>;
}) => {
  const early =
    (await guardedFound(session)) ?? (await secretFound({ session, secrets: run.secrets }));
  const commands =
    early === null ? await commandFailed({ session, checks: run.checks }) : noCommands;
  const found = early ?? commands.failure;
  return {
    checkFailure: found,
    tests: found === null && run.failFirst === true ? await session.failFirst() : [],
    flaky: commands.flaky,
  };
};
