import type { Exec } from '#/exec';
import { githubRepoUrl, type DiffFile, type RunDiff, type RunRecord } from '#/shared';

const COMMIT_ID = /^[0-9a-f]{4,64}$/;
const DIFF_FLAGS = ['--no-color', '--no-ext-diff', '--no-textconv', '--no-renames'];

// A binary file's numstat counts are "-": it counts as a file, with no lines.
const count = (text: string | undefined) => {
  const parsed = Number(text);
  return Number.isInteger(parsed) ? parsed : 0;
};

// numstat -z: "added\tremoved\tpath\0" per file, the path as git stores it.
const parseNumstat = (numstat: string): readonly DiffFile[] =>
  numstat
    .split('\0')
    .filter((entry) => entry !== '')
    .map((entry) => {
      const [added, removed, ...path] = entry.split('\t');
      return { path: path.join('\t'), added: count(added), removed: count(removed) };
    });

const compareUrl = async ({
  git,
  run,
}: {
  git: Exec;
  run: Pick<RunRecord, 'branch'> & { base: { branch: string } };
}) => {
  const [remote, pushed] = await Promise.all([
    git(['remote', 'get-url', 'origin']).catch(() => ''),
    git(['rev-parse', '--verify', '-q', `refs/remotes/origin/${run.branch}`]).then(
      () => true,
      () => false,
    ),
  ]);
  const repo = githubRepoUrl(remote);
  return pushed && repo !== null ? `${repo}/compare/${run.base.branch}...${run.branch}` : null;
};

// The files the run changed since the commit it started from. Null when git can't tell.
export const readDiff = async ({
  git,
  run,
}: {
  git: Exec;
  run: Pick<RunRecord, 'branch' | 'base'>;
}): Promise<RunDiff | null> => {
  const { base } = run;
  if (base === null || !COMMIT_ID.test(base.sha)) {
    return null;
  }
  // Under refs/heads/, so a branch name can never pass as an option.
  const ref = `refs/heads/${run.branch}`;
  try {
    const [numstat, link] = await Promise.all([
      git(['diff', ...DIFF_FLAGS, '--numstat', '-z', `${base.sha}...${ref}`, '--']),
      compareUrl({ git, run: { branch: run.branch, base } }),
    ]);
    const files = parseNumstat(numstat);
    return {
      files,
      added: files.reduce((sum, file) => sum + file.added, 0),
      removed: files.reduce((sum, file) => sum + file.removed, 0),
      compareUrl: link,
    };
  } catch {
    return null;
  }
};
