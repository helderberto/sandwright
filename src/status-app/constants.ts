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
