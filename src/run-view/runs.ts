import { shortRunId } from '#/shared';

import { reviewState } from './reviews.ts';
import type { RunRecord, RunStatus } from './types.ts';

export type RunTab = 'all' | 'running' | 'finished' | 'attention' | 'reviews';

export interface RunSummary {
  readonly running: number;
  readonly queued: number;
  readonly done: number;
  readonly attention: number;
}

export interface RunFilter {
  readonly tab: RunTab;
  readonly query: string;
}

export interface Batch {
  readonly batchId: string;
  readonly queuedAt: string;
  readonly runs: readonly RunRecord[];
}

const ATTENTION: readonly RunStatus[] = [
  'failed',
  'incomplete',
  'blocked',
  'interrupted',
  'stopped',
];
const ACTIVE: readonly RunStatus[] = ['queued', 'running', 'paused'];

// The server decides it with the shared rule: the latest run of a task, ended short, unresolved.
export const needsAttention = (run: RunRecord): boolean => run.triage.attention;

export const isActive = (status: RunStatus): boolean => ACTIVE.includes(status);

export const summarize = (runs: readonly RunRecord[]): RunSummary => ({
  running: runs.filter((run) => run.status === 'running').length,
  queued: runs.filter((run) => run.status === 'queued').length,
  done: runs.filter((run) => run.status === 'done').length,
  attention: runs.filter(needsAttention).length,
});

export const runTitle = (run: RunRecord): string =>
  run.issue ? `#${run.issue.number} ${run.issue.title}` : run.name;

export const repoName = (path: string): string =>
  path
    .split(/[\\/]/)
    .filter((part) => part !== '')
    .at(-1) ?? path;

const TAB_TESTS: Readonly<Record<RunTab, (run: RunRecord) => boolean>> = {
  all: () => true,
  running: (run) => isActive(run.status),
  finished: (run) => !isActive(run.status),
  attention: needsAttention,
  reviews: (run) => reviewState(run) !== null,
};

export const matchesTab = (run: RunRecord, tab: RunTab): boolean => TAB_TESTS[tab](run);

const searchText = (run: RunRecord): string =>
  [run.name, run.branch, run.repo, run.issue ? runTitle(run) : ''].join('\n').toLowerCase();

export const filterRuns = (runs: readonly RunRecord[], filter: RunFilter): readonly RunRecord[] => {
  const query = filter.query.trim().toLowerCase();
  return runs.filter(
    (run) =>
      matchesTab(run, filter.tab) &&
      (query === '' || shortRunId(run.id).startsWith(query) || searchText(run).includes(query)),
  );
};

const earliest = (runs: readonly RunRecord[]): string =>
  runs.map((run) => run.queuedAt).toSorted()[0] ?? '';

export const groupByBatch = (runs: readonly RunRecord[]): readonly Batch[] =>
  [...Map.groupBy(runs, (run) => run.batchId)]
    .map(([batchId, members]) => ({
      batchId,
      queuedAt: earliest(members),
      runs: members.toSorted((a, b) => a.queuedAt.localeCompare(b.queuedAt)),
    }))
    .toSorted((a, b) => b.queuedAt.localeCompare(a.queuedAt));

export const attentionBreakdown = (runs: readonly RunRecord[]): string =>
  ATTENTION.map((status) => ({
    status,
    count: runs.filter((run) => run.status === status && needsAttention(run)).length,
  }))
    .filter(({ count }) => count > 0)
    .map(({ status, count }) => `${count} ${status}`)
    .join(' · ');

export const totalCommits = (runs: readonly RunRecord[]): number =>
  runs.reduce((sum, run) => sum + (run.commits ?? 0), 0);

export const RUN_TABS: readonly RunTab[] = ['all', 'running', 'finished', 'attention', 'reviews'];

export const isRunTab = (value: string): value is RunTab => RUN_TABS.some((tab) => tab === value);

export const tabCounts = (runs: readonly RunRecord[]): Readonly<Record<RunTab, number>> =>
  ({
    ...Object.fromEntries(
      RUN_TABS.map((tab) => [tab, runs.filter((run) => matchesTab(run, tab)).length]),
    ),
    // The Reviews tab counts what is under review now, not every review.
    reviews: runs.filter((run) => reviewState(run) === 'reviewing').length,
  }) as Record<RunTab, number>;
