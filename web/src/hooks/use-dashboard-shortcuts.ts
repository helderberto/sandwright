import type { RefObject } from 'react';

import type { ActOnRun, ResolveRuns } from '@/lib/run-actions';
import { moveCursor, stepProject, type RunShortcut, type ShortcutAction } from '@/lib/shortcuts';
import { nextPreference, type ThemePreference } from '@/lib/theme';
import type { RunRecord } from '@/lib/types';

import type { NotificationSettings } from './use-notification-settings';
import { useRunPalette } from './use-run-palette';
import { useShortcuts } from './use-shortcuts';

export interface DashboardControls {
  readonly runs: readonly RunRecord[];
  readonly ids: readonly string[];
  readonly cursor: RunRecord | null;
  readonly sheetOpen: boolean;
  readonly helpOpen: boolean;
  readonly triageOpen: boolean;
  // Opens triage mode, on Needs attention only. Elsewhere t cycles the appearance.
  readonly openTriage: (() => void) | null;
  readonly searchRef: RefObject<HTMLInputElement | null>;
  readonly notifications: NotificationSettings;
  readonly preference: ThemePreference;
  readonly setPreference: (preference: ThemePreference) => void;
  readonly setCursor: (id: string | null) => void;
  readonly openRun: (id: string) => void;
  readonly setTab: (tab: string) => void;
  readonly toggleFollow: () => void;
  readonly toggleRail: () => void;
  // Repo paths in the rail's order, and the one shown. Null is all projects.
  readonly projects: readonly string[];
  readonly project: string | null;
  readonly setProject: (repo: string | null) => void;
  readonly setHelpOpen: (open: boolean) => void;
  readonly announce: (message: string) => void;
  // Null when the page can't write, as in LAN mode.
  readonly act: ActOnRun | null;
  readonly resolve: ResolveRuns | null;
}

// Each key acts only when the selected run allows it, as its drawer's buttons do.
const runShortcut = (controls: DashboardControls, action: RunShortcut) => () => {
  const { cursor, act, resolve } = controls;
  if (cursor === null || !cursor.allowedActions.includes(action)) {
    return;
  }
  if (action === 'resolve') {
    void resolve?.([cursor.id], null);
    return;
  }
  void act?.({ action, id: cursor.id, body: {} });
};

const projectsOf = ({ projects, project }: DashboardControls) => ({
  repos: projects,
  current: project,
});

// What each key does on the dashboard. Returns false for keys it leaves to the browser.
const perform = (controls: DashboardControls, action: ShortcutAction): boolean => {
  const { cursor, notifications } = controls;
  if (controls.triageOpen) {
    return false;
  }
  if (controls.helpOpen) {
    if (action === 'help') {
      controls.setHelpOpen(false);
    }
    return action === 'help';
  }
  if (action === 'next' || action === 'previous' || action === 'first' || action === 'last') {
    const id = moveCursor({ ids: controls.ids, current: cursor?.id ?? null, action });
    controls.setCursor(id);
    if (controls.sheetOpen && id !== null) {
      controls.openRun(id);
    }
    return true;
  }
  if (action.startsWith('tab:')) {
    controls.setTab(action.slice('tab:'.length));
    return true;
  }
  const actions: Readonly<Record<string, () => void>> = {
    open: () => {
      if (cursor !== null) {
        controls.openRun(cursor.id);
      }
    },
    search: () => {
      controls.searchRef.current?.focus();
    },
    follow: controls.toggleFollow,
    'toggle-rail': controls.toggleRail,
    'previous-project': () => {
      controls.setProject(stepProject({ ...projectsOf(controls), step: 'previous' }));
    },
    'next-project': () => {
      controls.setProject(stepProject({ ...projectsOf(controls), step: 'next' }));
    },
    'all-projects': () => {
      controls.setProject(null);
    },
    'copy-branch': () => {
      if (cursor !== null) {
        navigator.clipboard.writeText(cursor.branch).then(
          () => {
            controls.announce(`Copied ${cursor.branch}`);
          },
          () => undefined,
        );
      }
    },
    'open-pr': () => {
      if (cursor?.prUrl) {
        window.open(cursor.prUrl, '_blank', 'noreferrer');
      }
    },
    'cycle-theme': () => {
      if (controls.openTriage !== null) {
        controls.openTriage();
        return;
      }
      controls.setPreference(nextPreference(controls.preference));
    },
    'toggle-notifications': () => {
      if (notifications.notificationsOn) {
        notifications.disable();
      } else {
        notifications.enable();
      }
    },
    'toggle-sound': () => {
      notifications.setSound(!notifications.soundOn);
      controls.announce(notifications.soundOn ? 'Sound off' : 'Sound on');
    },
    help: () => {
      controls.setHelpOpen(true);
    },
    stop: runShortcut(controls, 'stop'),
    retry: runShortcut(controls, 'retry'),
    continue: runShortcut(controls, 'continue'),
    resolve: runShortcut(controls, 'resolve'),
  };
  actions[action]?.();
  return true;
};

// Also owns the command palette and the go-to keys, which share the page's controls.
export const useDashboardShortcuts = (controls: DashboardControls) => {
  useShortcuts((action) => perform(controls, action));
  return useRunPalette({ ...controls, onAct: controls.act, onResolve: controls.resolve });
};
