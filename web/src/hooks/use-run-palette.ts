import { navigate, REPORT_PATH, SETTINGS_PATH } from '@/hooks/use-page';
import { buildItems, type PaletteCommand } from '@/lib/palette-items';
import type { ActOnRun, ResolveRuns } from '@/lib/run-actions';
import { nextPreference, type ThemePreference } from '@/lib/theme';
import type { RunRecord } from '@/lib/types';

import { useCommandPalette } from './use-command-palette';
import { useGoTo, type GoToTarget } from './use-go-to';

export interface PaletteControls {
  readonly runs: readonly RunRecord[];
  readonly cursor: RunRecord | null;
  // Null when the page can't write, as in LAN mode: the actions show disabled then.
  readonly onAct: ActOnRun | null;
  readonly onResolve: ResolveRuns | null;
  readonly preference: ThemePreference;
  readonly setPreference: (preference: ThemePreference) => void;
  readonly openRun: (id: string) => void;
  readonly setProject: (repo: string | null) => void;
  readonly setTab: (tab: string) => void;
}

const focusProjects = () => {
  document.querySelector<HTMLElement>('[aria-label="Projects"] :is(button, a)')?.focus();
};

// The palette's items and what each does, plus the G R, G P and G A shortcuts.
export const useRunPalette = (controls: PaletteControls) => {
  const [open, setOpen] = useCommandPalette();
  const { runs, cursor, onAct, onResolve } = controls;

  const goTo = (target: GoToTarget) => {
    if (target === 'projects') {
      focusProjects();
    } else {
      controls.setTab(target === 'runs' ? 'all' : 'attention');
    }
  };
  useGoTo(goTo);

  const run = (command: PaletteCommand) => {
    if (command.kind === 'run') {
      controls.openRun(command.id);
    } else if (command.kind === 'project') {
      controls.setProject(command.repo);
    } else if (command.kind === 'theme') {
      controls.setPreference(nextPreference(controls.preference));
    } else if (command.kind === 'pair') {
      navigate(SETTINGS_PATH);
    } else if (command.kind === 'report') {
      navigate(REPORT_PATH);
    } else if (cursor !== null && command.action === 'resolve') {
      void onResolve?.([cursor.id], null);
    } else if (cursor !== null) {
      void onAct?.({ action: command.action, id: cursor.id, body: {} });
    }
  };

  return {
    open,
    onOpenChange: setOpen,
    onRun: run,
    items: buildItems({ runs, selected: cursor, canWrite: onAct !== null }),
  };
};
