import type { Exec } from '#/exec';
import { findSecret } from '#/shared';
import { DIFF, GUARDED_DIR } from './constants.ts';

const fileWithSecret = ({ diff, secrets }: { diff: string; secrets: readonly string[] }) =>
  diff.split('\n').reduce<{ file: string; found: string | null }>(
    (state, line) => {
      if (state.found !== null) {
        return state;
      }
      if (line.startsWith('+++ ')) {
        return { ...state, file: line.replace(/^\+\+\+ (b\/)?/, '') };
      }
      if (line.startsWith('+') && findSecret({ text: line.slice(1), secrets })) {
        return { ...state, found: state.file };
      }
      return state;
    },
    { file: '', found: null },
  ).found;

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
  const leaked = fileWithSecret({ diff, secrets });
  if (leaked !== null) {
    throw new Error(
      `it adds what looks like a secret to ${leaked}: review the branch, then ${then}`,
    );
  }
};
