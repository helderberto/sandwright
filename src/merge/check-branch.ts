import type { Exec } from '#/exec';
import { findSecretInDiff } from '#/shared';
import { DIFF } from './constants.ts';
import { guardedChange } from './guarded-change.ts';
import type { GuardedChange } from './types.ts';

const subject = ({ kind, file }: GuardedChange) => {
  if (kind === 'script') {
    return `the ${file} script, which a check runs`;
  }
  return kind === 'checks' || kind === 'suppressions' ? `${file}, which defines the checks` : file;
};

// Throws when a branch must not leave the agent's hands unread: it changes CI or the checks,
// or adds a secret. then: what the person does instead, such as "push it yourself".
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
  const changed = await guardedChange({ git, base: 'HEAD', branch });
  if (changed !== null) {
    throw new Error(`it changes ${subject(changed)}: review the branch, then ${then}`);
  }
  const diff = await git([...DIFF, '--unified=0', `HEAD...${branch}`]);
  const leaked = findSecretInDiff({ diff, secrets });
  if (leaked !== null) {
    throw new Error(
      `it adds what looks like a secret to ${leaked.file}: review the branch, then ${then}`,
    );
  }
};
