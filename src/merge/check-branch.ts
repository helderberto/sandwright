import { basename } from 'node:path';
import type { Exec } from '#/exec';
import {
  changedCheckScript,
  checkGuard,
  findSecretInDiff,
  isGuardedPath,
  PROJECT_FILE,
  SUPPRESSIONS_FILE,
  tightensSuppressions,
} from '#/shared';
import { DIFF, GUARDED_DIR } from './constants.ts';

// A file the ref lacks, or that isn't JSON, reads as undefined.
const showJson = ({ git, at }: { git: Exec; at: string }) =>
  git(['show', at])
    .then((content) => JSON.parse(content) as unknown)
    .catch(() => undefined);

const showText = ({ git, at }: { git: Exec; at: string }) =>
  git(['show', at]).catch(() => undefined);

// The first suppressions file the branch changes by more than tightening it.
const loosenedSuppressions = async ({
  git,
  branch,
  changed,
}: {
  git: Exec;
  branch: string;
  changed: readonly string[];
}) => {
  const files = changed.filter((path) => basename(path) === SUPPRESSIONS_FILE);
  const tightened = await Promise.all(
    files.map(async (path) => {
      const before = await showText({ git, at: `HEAD:${path}` });
      const after = await showText({ git, at: `${branch}:${path}` });
      return before !== undefined && after !== undefined && tightensSuppressions({ before, after });
    }),
  );
  return files.find((_, index) => !tightened[index]) ?? null;
};

// Read from HEAD, not the branch, so the branch can't loosen what guards it.
const changedCheck = async ({
  git,
  branch,
  changed,
}: {
  git: Exec;
  branch: string;
  changed: readonly string[];
}) => {
  const loosened = await loosenedSuppressions({ git, branch, changed });
  if (loosened !== null) {
    return `${loosened}, which defines the checks`;
  }
  const before = await showJson({ git, at: 'HEAD:package.json' });
  const guard = checkGuard({
    config: await showJson({ git, at: `HEAD:${PROJECT_FILE}` }),
    manifest: before,
  });
  const file = changed.find((path) => isGuardedPath({ path, paths: guard.paths }));
  if (file !== undefined) {
    return `${file}, which defines the checks`;
  }
  if (!changed.includes('package.json')) {
    return null;
  }
  const after = await showJson({ git, at: `${branch}:package.json` });
  const script = changedCheckScript({ scripts: guard.scripts, before, after });
  return script === null ? null : `the ${script} script, which a check runs`;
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
  const changed = (await git([...DIFF, '--name-only', '--no-renames', `HEAD...${branch}`])).split(
    '\n',
  );
  const guarded = changed.find((file) => file.startsWith(GUARDED_DIR));
  if (guarded !== undefined) {
    throw new Error(`it changes ${guarded}: review the branch, then ${then}`);
  }
  const check = await changedCheck({ git, branch, changed });
  if (check !== null) {
    throw new Error(`it changes ${check}: review the branch, then ${then}`);
  }
  const diff = await git([...DIFF, '--unified=0', `HEAD...${branch}`]);
  const leaked = findSecretInDiff({ diff, secrets });
  if (leaked !== null) {
    throw new Error(
      `it adds what looks like a secret to ${leaked.file}: review the branch, then ${then}`,
    );
  }
};
