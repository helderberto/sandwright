import type { Exec } from '#/exec';
import { findSecretInDiff } from '#/shared';
import { DIFF, GUARDED_DIR } from './constants.ts';

// Throws when a branch must not leave the agent's hands unread: it changes CI, or adds a secret.
// then: what the person does instead, such as "push it yourself".
export const checkBranch = async ({
  git,
  branch,
  secrets,
  then,
}: {
  git: Exec;
  branch: string;
  secrets: readonly string[];
  then: string;
}) => {
  const changed = await git([...DIFF, '--name-only', `HEAD...${branch}`]);
  const guarded = changed.split('\n').find((file) => file.startsWith(GUARDED_DIR));
  if (guarded !== undefined) {
    throw new Error(`it changes ${guarded}: review the branch, then ${then}`);
  }
  const diff = await git([...DIFF, '--unified=0', `HEAD...${branch}`]);
  const leaked = findSecretInDiff({ diff, secrets });
  if (leaked !== null) {
    throw new Error(
      `it adds what looks like a secret to ${leaked.file}: review the branch, then ${then}`,
    );
  }
};
