import type { ProjectStatus } from './types.ts';

const STATE_WIDTH = 14;

const MINUTE = 60_000;

const duration = (ms: number) =>
  ms % (60 * MINUTE) === 0 ? `${ms / (60 * MINUTE)}h` : `${Math.round(ms / MINUTE)}m`;

const line = ({ repo, state, dailyBudgetMs, parallel, healthIssue }: ProjectStatus) =>
  [
    `${state.padEnd(STATE_WIDTH)}${repo}`,
    ...(healthIssue === undefined ? [] : [`issue #${healthIssue}`]),
    ...(dailyBudgetMs === null ? [] : [`daily budget ${duration(dailyBudgetMs)}`]),
    ...(parallel === null ? [] : [`parallel ${parallel}`]),
  ].join('  ');

export const formatProjects = (statuses: readonly ProjectStatus[]) =>
  statuses.length === 0
    ? 'No projects to watch. Add one: sandwright watch add <path>'
    : statuses.map(line).join('\n');
