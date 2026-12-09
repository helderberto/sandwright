import type { Exec } from '#/exec';
import { changedFiles } from '#/merge';
import { touchesHoldPaths } from './touches-hold-paths.ts';

// A run with criteria only a person can check waits as a draft when it touches a held path.
export const holdForPerson = async ({
  git,
  run,
}: {
  git: Exec;
  run: { branch: string; needsYou: readonly string[]; holdPaths: readonly string[] };
}) =>
  run.needsYou.length > 0 &&
  run.holdPaths.length > 0 &&
  touchesHoldPaths({
    files: await changedFiles({ git, branch: run.branch }),
    holdPaths: run.holdPaths,
  });
