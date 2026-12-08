import type { StatusTab } from './types.ts';

// Under this many columns, the projects pane hides and p picks a project.
export const NARROW_COLUMNS = 100;

export const STATUS_TABS: readonly StatusTab[] = ['all', 'running', 'finished', 'attention'];

export const TAB_LABELS: Readonly<Record<StatusTab, string>> = {
  all: 'All',
  running: 'Running',
  finished: 'Finished',
  attention: 'Needs attention',
};

// The run rows shown at once. The list scrolls to keep the selected run in view.
export const RUN_ROWS = 15;

// The log rows shown at once. u and d scroll half of them.
export const LOG_ROWS = 12;
