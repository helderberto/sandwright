import type { WatchedProject } from '#/config';

// The run arguments that watch one listed project.
export const projectArgv = ({ repo, dailyBudgetMs, parallel }: WatchedProject) => [
  '--issues',
  '--watch',
  '--repo',
  repo,
  ...(dailyBudgetMs === null ? [] : ['--daily-budget', `${Math.round(dailyBudgetMs / 1000)}s`]),
  ...(parallel === null ? [] : ['--parallel', String(parallel)]),
];
