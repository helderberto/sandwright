import { realpath } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createHostGit } from '#/exec';
import { readRunRecords } from '#/run-state';
import { DEFAULT_BRANCH_PREFIX, prefixesOf, type RunRecord } from '#/shared';
import { applyClean } from './apply-clean.ts';
import { liveBranches } from './live-branches.ts';
import { leftoverCount, planClean } from './plan-clean.ts';
import { readCleanFacts } from './read-clean-facts.ts';
import type { CleanArgs, CleanResult } from './types.ts';

const realOrSame = (path: string) => realpath(path).catch(() => resolve(path));

// Runs in flight in this repo, however each record wrote its path.
const liveBranchesIn = async ({
  repo,
  records,
}: {
  repo: string;
  records: readonly RunRecord[];
}) => {
  const real = await Promise.all(
    records.map(async (record) => ({ ...record, repo: await realOrSame(record.repo) })),
  );
  return liveBranches({ records: real, repo: await realOrSame(repo) });
};

const planFor = async ({
  repo,
  runsDir,
  prefix,
  branches,
  force,
}: Omit<CleanArgs, 'yes'> & { runsDir: string; prefix: string }) => {
  const git = createHostGit(repo);
  const records = await readRunRecords({ dir: runsDir });
  const [facts, live] = await Promise.all([
    readCleanFacts({ repo, git, branches, prefixes: prefixesOf({ current: prefix, records }) }),
    liveBranchesIn({ repo, records }),
  ]);
  return { git, plan: planClean({ ...facts, liveBranches: live, force }) };
};

// Without yes, only plans.
export const cleanRepo = async ({
  yes,
  ...input
}: CleanArgs & { runsDir: string; prefix: string }): Promise<CleanResult> => {
  const { git, plan } = await planFor(input);
  return yes ? applyClean({ plan, git }) : { plan, applied: false, errors: [] };
};

// Worktree folders under .sandwright/worktrees/ or the older .sandcastle/worktrees/ that no running run uses.
export const countLeftoverWorktrees = async ({
  repo,
  runsDir,
}: {
  repo: string;
  runsDir: string;
}) =>
  leftoverCount(
    (await planFor({ repo, runsDir, prefix: DEFAULT_BRANCH_PREFIX, branches: false, force: false }))
      .plan,
  );
