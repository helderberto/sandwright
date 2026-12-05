import { realpath } from 'node:fs/promises';
import { resolve } from 'node:path';
import { createExec } from '#/issues';
import { readRunRecords } from '#/run-state';
import { applyClean } from './apply-clean.ts';
import { liveBranches } from './live-branches.ts';
import { leftoverCount, planClean } from './plan-clean.ts';
import { readCleanFacts } from './read-clean-facts.ts';
import type { CleanArgs, CleanResult } from './types.ts';

const realOrSame = (path: string) => realpath(path).catch(() => resolve(path));

// Runs in flight in this repo, however each record wrote its path.
const liveBranchesIn = async ({ repo, runsDir }: { repo: string; runsDir: string }) => {
  const records = await readRunRecords({ dir: runsDir });
  const real = await Promise.all(
    records.map(async (record) => ({ ...record, repo: await realOrSame(record.repo) })),
  );
  return liveBranches({ records: real, repo: await realOrSame(repo) });
};

const planFor = async ({
  repo,
  runsDir,
  branches,
  force,
}: Omit<CleanArgs, 'yes'> & { runsDir: string }) => {
  const git = createExec({ bin: 'git', cwd: repo });
  const [facts, live] = await Promise.all([
    readCleanFacts({ repo, git, branches }),
    liveBranchesIn({ repo, runsDir }),
  ]);
  return { git, plan: planClean({ ...facts, liveBranches: live, force }) };
};

// Without yes, only plans.
export const cleanRepo = async ({
  yes,
  ...input
}: CleanArgs & { runsDir: string }): Promise<CleanResult> => {
  const { git, plan } = await planFor(input);
  return yes ? applyClean({ plan, git }) : { plan, applied: false, errors: [] };
};

// Worktree folders under .sandcastle/worktrees/ that no running run uses.
export const countLeftoverWorktrees = async ({
  repo,
  runsDir,
}: {
  repo: string;
  runsDir: string;
}) => leftoverCount((await planFor({ repo, runsDir, branches: false, force: false })).plan);
