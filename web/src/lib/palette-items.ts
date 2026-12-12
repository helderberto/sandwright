import { listProjects, repoName, runTitle, type RunRecord } from '#/run-view';
import { shortRunId } from '#/shared';

import type { RunShortcut } from './shortcuts';

export type PaletteGroup = 'Runs' | 'Projects' | 'Actions';

export type PaletteCommand =
  | { readonly kind: 'run'; readonly id: string }
  | { readonly kind: 'project'; readonly repo: string | null }
  | { readonly kind: 'act'; readonly action: RunShortcut }
  | { readonly kind: 'theme' }
  | { readonly kind: 'pair' }
  | { readonly kind: 'report' }
  | { readonly kind: 'projects' };

export interface PaletteItem {
  readonly id: string;
  readonly group: PaletteGroup;
  readonly label: string;
  readonly detail: string;
  readonly keywords: string;
  readonly command: PaletteCommand;
  // Why the item can't run now; null when it can.
  readonly disabled: string | null;
}

export const READ_ONLY = 'Read-only here: open the dashboard on this machine';

const RUN_LIMIT = 8;

const ACTIONS: readonly { readonly action: RunShortcut; readonly label: string }[] = [
  { action: 'stop', label: 'Stop the selected run' },
  { action: 'retry', label: 'Retry the selected run' },
  { action: 'continue', label: 'Continue the selected run' },
  { action: 'resolve', label: 'Resolve the selected run' },
];

const newestFirst = (a: RunRecord, b: RunRecord): number =>
  (b.startedAt ?? b.queuedAt).localeCompare(a.startedAt ?? a.queuedAt);

const actionReason = ({
  action,
  selected,
  canWrite,
}: {
  readonly action: RunShortcut;
  readonly selected: RunRecord | null;
  readonly canWrite: boolean;
}): string | null => {
  if (!canWrite) {
    return READ_ONLY;
  }
  if (selected === null) {
    return 'Select a run first';
  }
  return selected.allowedActions.includes(action) ? null : 'The selected run does not allow it';
};

export const buildItems = ({
  runs,
  selected,
  canWrite,
}: {
  readonly runs: readonly RunRecord[];
  readonly selected: RunRecord | null;
  readonly canWrite: boolean;
}): readonly PaletteItem[] => [
  ...runs.toSorted(newestFirst).map((run) => ({
    id: `run:${run.id}`,
    group: 'Runs' as const,
    label: runTitle(run),
    detail: `${repoName(run.repo)} · ${shortRunId(run.id)} · ${run.branch}`,
    keywords: `${run.id} ${shortRunId(run.id)} ${run.branch} ${run.issue?.number ?? ''}`,
    command: { kind: 'run' as const, id: run.id },
    disabled: null,
  })),
  ...listProjects(runs).map(({ repo, label }) => ({
    id: `project:${repo}`,
    group: 'Projects' as const,
    label,
    detail: repo,
    keywords: repo,
    command: { kind: 'project' as const, repo },
    disabled: null,
  })),
  ...ACTIONS.map(({ action, label }) => ({
    id: `act:${action}`,
    group: 'Actions' as const,
    label,
    detail: '',
    keywords: action,
    command: { kind: 'act' as const, action },
    disabled: actionReason({ action, selected, canWrite }),
  })),
  {
    id: 'theme',
    group: 'Actions',
    label: 'Switch theme',
    detail: 'System, light, dark',
    keywords: 'appearance dark light',
    command: { kind: 'theme' },
    disabled: null,
  },
  {
    id: 'pair',
    group: 'Actions',
    label: 'Pair a phone',
    detail: 'Settings',
    keywords: 'device',
    command: { kind: 'pair' },
    disabled: canWrite ? null : READ_ONLY,
  },
  {
    id: 'projects',
    group: 'Actions',
    label: 'Open the projects page',
    detail: 'Compare every project',
    keywords: 'health budget',
    command: { kind: 'projects' },
    disabled: null,
  },
  {
    id: 'report',
    group: 'Actions',
    label: 'Open the morning report',
    detail: '',
    keywords: 'summary',
    command: { kind: 'report' },
    disabled: null,
  },
];

export const filterItems = (
  items: readonly PaletteItem[],
  query: string,
): readonly PaletteItem[] => {
  const words = query.toLowerCase().split(/\s+/).filter(Boolean);
  const matched = items.filter((item) => {
    const text = `${item.label} ${item.detail} ${item.keywords}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
  if (words.length > 0) {
    return matched;
  }
  return [
    ...matched.filter((item) => item.group === 'Runs').slice(0, RUN_LIMIT),
    ...matched.filter((item) => item.group !== 'Runs'),
  ];
};
