import { findSecretInDiff, type FailFirstResult } from '#/shared';
import {
  SECRET_CHECK,
  FAIL_FIRST_CHECK,
  type CheckFailure,
  type Failure,
} from './checks-prompt.ts';
import type { CheckSession, TestOnBase } from './types.ts';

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

export const commandFailed = ({
  session,
  checks,
}: {
  session: CheckSession;
  checks: readonly string[];
}) =>
  checks.reduce<Promise<CheckFailure | null>>(async (previous, command) => {
    const found = await previous;
    if (found !== null) {
      return found;
    }
    const { exitCode, output } = await session.exec(command);
    return exitCode === 0 ? null : { command, exitCode, output };
  }, Promise.resolve(null));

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
    ? { command: FAIL_FIRST_CHECK, passing: tests.map(({ file }) => file) }
    : null;
