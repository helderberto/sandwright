import { basename } from 'node:path';
import type { Exec } from '#/exec';
import {
  changedCheckScript,
  checkGuard,
  isGuardedPath,
  PROJECT_FILE,
  SUPPRESSIONS_FILE,
  tightensSuppressions,
} from '#/shared';
import { DIFF, GUARDED_DIR } from './constants.ts';
import type { GuardedChange } from './types.ts';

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
  base,
  branch,
  changed,
}: {
  git: Exec;
  base: string;
  branch: string;
  changed: readonly string[];
}) => {
  const files = changed.filter((path) => basename(path) === SUPPRESSIONS_FILE);
  const tightened = await Promise.all(
    files.map(async (path) => {
      const before = await showText({ git, at: `${base}:${path}` });
      const after = await showText({ git, at: `${branch}:${path}` });
      return before !== undefined && after !== undefined && tightensSuppressions({ before, after });
    }),
  );
  return files.find((_, index) => !tightened[index]) ?? null;
};

// Read from the base, not the branch, so the branch can't loosen what guards it.
const changedCheck = async ({
  git,
  base,
  branch,
  changed,
}: {
  git: Exec;
  base: string;
  branch: string;
  changed: readonly string[];
}): Promise<GuardedChange | null> => {
  const loosened = await loosenedSuppressions({ git, base, branch, changed });
  if (loosened !== null) {
    return { kind: 'suppressions', file: loosened };
  }
  const before = await showJson({ git, at: `${base}:package.json` });
  const guard = checkGuard({
    config: await showJson({ git, at: `${base}:${PROJECT_FILE}` }),
    manifest: before,
  });
  const file = changed.find((path) => isGuardedPath({ path, paths: guard.paths }));
  if (file !== undefined) {
    return { kind: 'checks', file };
  }
  if (!changed.includes('package.json')) {
    return null;
  }
  const after = await showJson({ git, at: `${branch}:package.json` });
  const script = changedCheckScript({ scripts: guard.scripts, before, after });
  return script === null ? null : { kind: 'script', file: script };
};

// What the branch changed since `base` that the agent must not: CI, the changelog, or what
// defines the checks. A suppressions file that only tightens is no change. Null when none.
export const guardedChange = async ({
  git,
  base,
  branch,
}: {
  git: Exec;
  base: string;
  branch: string;
}): Promise<GuardedChange | null> => {
  const changed = (
    await git([...DIFF, '--name-only', '--no-renames', `${base}...${branch}`])
  ).split('\n');
  const ci = changed.find((file) => file.startsWith(GUARDED_DIR));
  if (ci !== undefined) {
    return { kind: 'ci', file: ci };
  }
  const changelog = changed.find((file) => basename(file) === 'CHANGELOG.md');
  if (changelog !== undefined) {
    return { kind: 'changelog', file: changelog };
  }
  return changedCheck({ git, base, branch, changed });
};
