import type { UpdateSession } from './types.ts';

interface CatchUp {
  readonly session: Pick<UpdateSession, 'exec'>;
  // base: the default branch as fetched on the host, such as origin/main.
  readonly run: { base: string; checks: readonly string[] };
}

const head = async (session: CatchUp['session']) =>
  (await session.exec('git rev-parse HEAD')).output.trim();

const checksPass = ({ session, run }: CatchUp) =>
  run.checks.reduce<Promise<boolean>>(
    async (previous, command) => (await previous) && (await session.exec(command)).exitCode === 0,
    Promise.resolve(true),
  );

// Merges the default branch in before a review, so the review diff is against current main.
// A conflict or a failed check leaves the branch as it was: the keeper deals with it at merge.
export const catchUpWithMain = async ({ session, run }: CatchUp) => {
  const before = await head(session);
  const merged = await session.exec(`git merge --no-edit '${run.base}'`);
  if (merged.exitCode !== 0) {
    await session.exec('git merge --abort');
    return;
  }
  if ((await head(session)) === before) {
    return;
  }
  if (!(await checksPass({ session, run }))) {
    await session.exec(`git reset --hard '${before}'`);
  }
};
