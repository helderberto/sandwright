import { isActive } from '#/run-view';

import { githubRef } from './github-ref';
import { landingState } from './landing';
import { QUICK_LABELS, recommendedStep } from './quick-actions';
import type { RunRecord } from './types';

export type BranchState = 'replaced' | 'pr-open' | 'pr-closed' | 'needs-you' | 'unpublished';

// Each pull request's state by its url, as /api/pulls reads it from GitHub.
export type PullStates = Readonly<Record<string, 'open' | 'merged' | 'closed'>>;

export interface OpenBranch {
  readonly branch: string;
  // The branch's latest run.
  readonly run: RunRecord;
  readonly state: BranchState;
  // What to do with it, in a few words.
  readonly next: string;
  // Where to read it on GitHub, when there is a page for it.
  readonly link: { readonly label: string; readonly href: string } | null;
}

const issueKey = (run: RunRecord): string | null =>
  run.issue === null ? null : `${run.repo}#${run.issue.number}`;

// Each issue's merged pull request, from any of its runs: an older branch of that issue is spent.
const landedByIssue = (
  runs: readonly RunRecord[],
  pulls: PullStates,
): ReadonlyMap<string, string> =>
  new Map(
    runs.flatMap((run) => {
      const key = issueKey(run);
      return key !== null && run.prUrl !== null && pulls[run.prUrl] === 'merged'
        ? [[key, run.prUrl] as const]
        : [];
    }),
  );

const nextStepOf = (
  run: RunRecord,
  { pulls, landed }: { readonly pulls: PullStates; readonly landed: ReadonlyMap<string, string> },
): Omit<OpenBranch, 'branch' | 'run'> => {
  const key = issueKey(run);
  const { supersededBy } = run.triage;
  const replaced = supersededBy?.url ?? (key === null ? null : (landed.get(key) ?? null));
  if (replaced !== null) {
    const why = supersededBy?.runId === null ? 'is closed' : 'landed the work';
    return {
      state: 'replaced',
      next: `Discard it: ${githubRef(replaced)} ${why}`,
      link: { label: githubRef(replaced), href: replaced },
    };
  }
  if (run.prUrl !== null && pulls[run.prUrl] === 'closed') {
    return {
      state: 'pr-closed',
      next: `Discard it, or reopen ${githubRef(run.prUrl)}`,
      link: { label: githubRef(run.prUrl), href: run.prUrl },
    };
  }
  if (run.prUrl !== null) {
    return {
      state: 'pr-open',
      next: `Review and merge ${githubRef(run.prUrl)}`,
      link: { label: githubRef(run.prUrl), href: run.prUrl },
    };
  }
  const compare = run.diff?.compareUrl ?? null;
  const link = compare === null ? null : { label: 'Changes', href: compare };
  if (run.status !== 'done') {
    const next =
      run.status === 'blocked'
        ? 'Answer it, then continue'
        : `${QUICK_LABELS[recommendedStep(run)]} it`;
    return { state: 'needs-you', next, link };
  }
  return { state: 'unpublished', next: 'Open a PR for it, or discard it', link };
};

// What needs you first; what is spent last.
export const BRANCH_ORDER: readonly BranchState[] = [
  'needs-you',
  'unpublished',
  'pr-open',
  'pr-closed',
  'replaced',
];

const latestFirst = (a: RunRecord, b: RunRecord) => b.queuedAt.localeCompare(a.queuedAt);

// Branches with finished work no pull request has merged, each with what to do with it.
export const openBranches = (
  runs: readonly RunRecord[],
  pulls: PullStates = {},
): readonly OpenBranch[] => {
  const open = runs
    .filter(
      (run) =>
        !isActive(run.status) &&
        (run.commits ?? 0) > 0 &&
        run.resolvedAt === null &&
        landingState({ run, batchRuns: runs })?.kind !== 'merged' &&
        (run.prUrl === null || pulls[run.prUrl] !== 'merged'),
    )
    .toSorted(latestFirst);
  const landed = landedByIssue(runs, pulls);
  const latest = [...new Map(open.toReversed().map((run) => [run.branch, run])).values()];
  return latest
    .toSorted(latestFirst)
    .map((run) => ({ branch: run.branch, run, ...nextStepOf(run, { pulls, landed }) }))
    .toSorted((a, b) => BRANCH_ORDER.indexOf(a.state) - BRANCH_ORDER.indexOf(b.state));
};
