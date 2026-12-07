import type { FailedCommand, MainMoved, UpdateSession } from './types.ts';

interface Update {
  readonly session: UpdateSession;
  // base: the default branch as fetched on the host, such as origin/main.
  readonly run: { base: string; checks: readonly string[] };
}

const mergeBase = async ({ session, run }: Update): Promise<MainMoved | null> => {
  const command = `git merge --no-edit '${run.base}'`;
  const { exitCode, output } = await session.exec(command);
  if (exitCode === 0) {
    return null;
  }
  const unmerged = await session.exec('git diff --name-only --diff-filter=U');
  const conflicts = unmerged.output.split('\n').filter((line) => line !== '');
  if (conflicts.length === 0) {
    return { command, exitCode, output };
  }
  // The agent merges again itself, from a clean tree.
  await session.exec('git merge --abort');
  return { conflicts };
};

const failedCheck = ({ session, run }: Update) =>
  run.checks.reduce<Promise<FailedCommand | null>>(async (previous, command) => {
    const found = await previous;
    if (found !== null) {
      return found;
    }
    const { exitCode, output } = await session.exec(command);
    return exitCode === 0 ? null : { command, exitCode, output };
  }, Promise.resolve(null));

const failure = async (update: Update) => (await mergeBase(update)) ?? failedCheck(update);

const reason = ({ base, failure: found }: { base: string; failure: MainMoved }) =>
  'conflicts' in found
    ? `${base} moved, and the branch conflicts with it in ${found.conflicts.join(', ')}`
    : `${base} moved, and \`${found.command}\` fails once it is merged in`;

// Merges the default branch into the run's branch, then runs the checks.
// A conflict or a failed check gets one agent pass. Throws the reason when it still fails.
export const updateWithMain = async (update: Update) => {
  const found = await failure(update);
  if (found === null) {
    return;
  }
  await update.session.fix(found);
  const left = await failure(update);
  if (left !== null) {
    throw new Error(reason({ base: update.run.base, failure: left }));
  }
};
