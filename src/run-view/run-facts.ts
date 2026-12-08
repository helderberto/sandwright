import type { RunBatch, RunRecord } from './types.ts';

const THOUSAND = 1000;
const MILLION = THOUSAND * THOUSAND;

// Sandcastle names a branch's worktree after it, with slashes turned to dashes.
export const worktreePath = (run: RunRecord): string =>
  `${run.repo}/.sandcastle/worktrees/${run.branch.replaceAll('/', '-')}`;

export const budgetLeft = (options: {
  readonly batch: RunBatch;
  readonly now: number;
}): number | null => {
  const { budgetEndsAt } = options.batch;
  return budgetEndsAt === null ? null : Math.max(0, Date.parse(budgetEndsAt) - options.now);
};

const shortened = (count: number, unit: number) => `${Number((count / unit).toFixed(1))}`;

export const formatTokens = (count: number): string => {
  if (count >= MILLION) {
    return `${shortened(count, MILLION)}M`;
  }
  return count >= THOUSAND ? `${shortened(count, THOUSAND)}k` : String(count);
};
