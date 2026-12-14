import { MAIN_RED } from '#/shared';
import type { Failure } from './checks-prompt.ts';
import { commandFailed } from './find-failure.ts';
import type { CheckSession, ChecksRun } from './types.ts';

// A check that fails on the base commit too is main's fault, not the branch's: the run ends as a
// machine stop, so the watch retries it after backoff while the fix-main flow handles main.
export const stopIfMainRed = async ({
  session,
  failure,
}: {
  session: Pick<CheckSession, 'failsOnBase'>;
  failure: Failure | null;
}) => {
  if (failure !== null && 'exitCode' in failure && (await session.failsOnBase(failure))) {
    throw new Error(`${MAIN_RED}${failure.command}`);
  }
};

// An agent that says it is blocked may have hit a red main. Rerun the checks to find out.
export const stopIfBlockedOnMainRed = async ({
  session,
  run,
}: {
  session: CheckSession;
  run: Pick<ChecksRun, 'checks'>;
}) => {
  const { failure } = await session.turn(() => commandFailed({ session, checks: run.checks }));
  await stopIfMainRed({ session, failure });
};
