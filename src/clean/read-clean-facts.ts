import { readdir, realpath } from 'node:fs/promises';
import { basename, dirname, join, resolve } from 'node:path';
import type { Exec } from '#/exec';
import { FALLBACK_DEFAULT_BRANCHES, LEGACY_WORKTREES_DIR, WORKTREES_DIR } from './constants.ts';
import { parseWorktreeList, type ListedWorktree } from './parse-worktree-list.ts';
import type { BranchFacts, RepoFacts, WorktreeFact } from './types.ts';

const HEADS = 'refs/heads/';
const REMOTES = 'refs/remotes/';

const lines = (output: string) => output.split('\n').filter((line) => line.trim() !== '');

const succeeded = (run: Promise<string>) =>
  run.then(
    (output) => output.trim(),
    () => null,
  );

const realOrSame = (path: string) => realpath(path).catch(() => resolve(path));

const folders = async (dir: string) => {
  const entries = await readdir(dir, { withFileTypes: true }).catch(() => []);
  return entries.filter((entry) => entry.isDirectory()).map(({ name }) => name);
};

const listWorktrees = async (git: Exec) => {
  const listed = parseWorktreeList(await git(['worktree', 'list', '--porcelain']));
  return Promise.all(
    listed.map(async (entry) => ({ ...entry, path: await realOrSame(entry.path) })),
  );
};

const dirtyFiles = async ({ git, path }: { git: Exec; path: string }) =>
  lines(await git(['-C', path, 'status', '--porcelain'])).length;

const worktreeFacts = async ({
  git,
  dir,
  names,
  inside,
}: {
  git: Exec;
  dir: string;
  names: readonly string[];
  inside: readonly ListedWorktree[];
}): Promise<readonly WorktreeFact[]> => {
  const all = [...new Set([...names, ...inside.map(({ path }) => basename(path))])].sort();
  return Promise.all(
    all.map(async (name) => {
      const listed = inside.find(({ path }) => basename(path) === name);
      const path = listed?.path ?? join(dir, name);
      const registered = listed !== undefined;
      const exists = names.includes(name);
      return {
        path,
        name,
        branch: listed?.branch ?? null,
        registered,
        exists,
        locked: listed?.locked ?? false,
        dirtyFiles: registered && exists ? await dirtyFiles({ git, path }) : 0,
      };
    }),
  );
};

// The branch runs start from: origin/HEAD, or else main or master.
export const defaultBranch = async (git: Exec) => {
  const remote = await succeeded(git(['symbolic-ref', '-q', `${REMOTES}origin/HEAD`]));
  if (remote !== null && remote !== '') {
    return { ref: remote, name: remote.slice(REMOTES.length) };
  }
  const found = await Promise.all(
    FALLBACK_DEFAULT_BRANCHES.map((name) =>
      succeeded(git(['rev-parse', '--verify', '-q', `${HEADS}${name}`])).then((sha) =>
        sha === null ? null : { ref: `${HEADS}${name}`, name },
      ),
    ),
  );
  const branch = found.find((entry) => entry !== null);
  if (branch === undefined) {
    throw new Error(
      `Couldn't find the default branch: no origin/HEAD, ${FALLBACK_DEFAULT_BRANCHES.join(' or ')}`,
    );
  }
  return branch;
};

const branchNames = async ({
  git,
  extra,
  prefixes,
}: {
  git: Exec;
  extra: readonly string[];
  prefixes: readonly string[];
}) =>
  lines(
    await git([
      'for-each-ref',
      '--format=%(refname)',
      ...extra,
      ...prefixes.map((prefix) => `${HEADS}${prefix}`),
    ]),
  ).map((ref) => ref.slice(HEADS.length));

const branchFacts = async ({
  git,
  prefixes,
}: {
  git: Exec;
  prefixes: readonly string[];
}): Promise<BranchFacts> => {
  const base = await defaultBranch(git);
  const [names, mergedIntoHead] = await Promise.all([
    branchNames({ git, extra: [], prefixes }),
    branchNames({ git, extra: ['--merged', 'HEAD'], prefixes }),
  ]);
  const branches = await Promise.all(
    names.map(async (name) => ({
      name,
      ahead: Number(await git(['rev-list', '--count', `${base.ref}..${HEADS}${name}`])),
      mergedIntoHead: mergedIntoHead.includes(name),
    })),
  );
  return { defaultBranch: base.name, branches };
};

// What's in the repo: worktrees under .sandwright/worktrees/ (and the older .sandcastle/worktrees/) and, with branches, sandwright's branches.
export const readCleanFacts = async ({
  repo,
  git,
  branches,
  prefixes,
}: {
  repo: string;
  git: Exec;
  branches: boolean;
  // Where sandwright's branches start, as prefixesOf lists them.
  prefixes: readonly string[];
}): Promise<RepoFacts> => {
  const root = await realOrSame(repo);
  const places = [WORKTREES_DIR, LEGACY_WORKTREES_DIR].map((relative) => ({
    dir: join(root, relative),
    dirs: [join(root, relative), resolve(repo, relative)],
  }));
  const [named, listed, currentBranch] = await Promise.all([
    Promise.all(places.map(async (place) => ({ ...place, names: await folders(place.dir) }))),
    listWorktrees(git),
    succeeded(git(['symbolic-ref', '--short', '-q', 'HEAD'])),
  ]);
  const isInside = ({ path }: ListedWorktree) =>
    places.some(({ dirs }) => dirs.includes(dirname(path)));
  const found = await Promise.all(
    named.map(({ dir, dirs, names }) =>
      worktreeFacts({
        git,
        dir,
        names,
        inside: listed.filter(({ path }) => dirs.includes(dirname(path))),
      }),
    ),
  );
  return {
    worktrees: found.flat(),
    checkedOutElsewhere: listed.flatMap((entry) =>
      isInside(entry) || entry.branch === null ? [] : [entry.branch],
    ),
    currentBranch: currentBranch === '' ? null : currentBranch,
    branches: branches ? await branchFacts({ git, prefixes }) : null,
  };
};
