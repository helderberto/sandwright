import type { RunTab } from '#/run-view';

export type CursorAction = 'next' | 'previous' | 'first' | 'last';

export type ShortcutAction =
  | CursorAction
  | 'open'
  | 'search'
  | `tab:${RunTab}`
  | 'follow'
  | 'copy-branch'
  | 'open-pr'
  | 'cycle-theme'
  | 'toggle-notifications'
  | 'toggle-sound'
  | 'toggle-rail'
  | 'previous-project'
  | 'next-project'
  | 'all-projects'
  | 'help'
  | RunShortcut;

// Each runs on the selected run, when it allows the action and the page can write.
export type RunShortcut = 'stop' | 'retry' | 'continue' | 'resolve';

export interface KeyInput {
  readonly key: string;
  readonly ctrlKey: boolean;
  readonly metaKey: boolean;
  readonly altKey: boolean;
  // Focus is in a text field, where every key is text.
  readonly typing: boolean;
  // Focus is on a button or link, which Enter already presses.
  readonly onControl: boolean;
}

const KEYS: Readonly<Record<string, ShortcutAction>> = {
  j: 'next',
  ArrowDown: 'next',
  k: 'previous',
  ArrowUp: 'previous',
  g: 'first',
  G: 'last',
  Enter: 'open',
  o: 'open',
  '/': 'search',
  '1': 'tab:all',
  '2': 'tab:running',
  '3': 'tab:finished',
  '4': 'tab:attention',
  '5': 'tab:reviews',
  f: 'follow',
  c: 'copy-branch',
  p: 'open-pr',
  t: 'cycle-theme',
  n: 'toggle-notifications',
  m: 'toggle-sound',
  b: 'toggle-rail',
  '[': 'previous-project',
  ']': 'next-project',
  '0': 'all-projects',
  '?': 'help',
  s: 'stop',
  r: 'retry',
  C: 'continue',
  x: 'resolve',
};

export const actionFor = (input: KeyInput): ShortcutAction | null => {
  if (input.typing || input.ctrlKey || input.metaKey || input.altKey) {
    return null;
  }
  if (input.key === 'Enter' && input.onControl) {
    return null;
  }
  return Object.hasOwn(KEYS, input.key) ? (KEYS[input.key] ?? null) : null;
};

export const moveCursor = (move: {
  readonly ids: readonly string[];
  readonly current: string | null;
  readonly action: CursorAction;
}): string | null => {
  const { ids, current, action } = move;
  const index = current === null ? -1 : ids.indexOf(current);
  if (action === 'first' || index === -1) {
    return action === 'last' ? (ids.at(-1) ?? null) : (ids[0] ?? null);
  }
  if (action === 'last') {
    return ids.at(-1) ?? null;
  }
  const step = action === 'next' ? 1 : -1;
  return ids[Math.min(ids.length - 1, Math.max(0, index + step))] ?? null;
};

// Steps through all projects, then each project in the rail's order. Null is all projects.
export const stepProject = (move: {
  readonly repos: readonly string[];
  readonly current: string | null;
  readonly step: 'next' | 'previous';
}): string | null => {
  const stops = [null, ...move.repos];
  const index = Math.max(0, stops.indexOf(move.current));
  const offset = move.step === 'next' ? 1 : -1;
  return stops[Math.min(stops.length - 1, Math.max(0, index + offset))] ?? null;
};

export interface ShortcutGroup {
  readonly title: string;
  readonly items: readonly { readonly keys: readonly string[]; readonly label: string }[];
}

export const SHORTCUT_GROUPS: readonly ShortcutGroup[] = [
  {
    title: 'Runs',
    items: [
      { keys: ['j', '↓'], label: 'Next run' },
      { keys: ['k', '↑'], label: 'Previous run' },
      { keys: ['g', 'G'], label: 'First run, last run' },
      { keys: ['Enter', 'o'], label: 'Open the selected run' },
      { keys: ['Esc'], label: 'Close the run, or clear the search' },
    ],
  },
  {
    title: 'Projects',
    items: [
      { keys: ['[', ']'], label: 'Previous project, next project' },
      { keys: ['0'], label: 'All projects' },
    ],
  },
  {
    title: 'Go to',
    items: [
      { keys: ['⌘K', 'Ctrl K'], label: 'Command palette' },
      { keys: ['g', 'r'], label: 'Runs' },
      { keys: ['g', 'p'], label: 'Projects' },
      { keys: ['g', 'a'], label: 'Needs attention' },
    ],
  },
  {
    title: 'Filter',
    items: [
      { keys: ['/'], label: 'Search' },
      {
        keys: ['1', '2', '3', '4', '5'],
        label: 'All, Running, Finished, Needs attention, Reviews',
      },
    ],
  },
  {
    title: 'Selected run',
    items: [
      { keys: ['f'], label: 'Follow the log on or off' },
      { keys: ['c'], label: 'Copy the branch' },
      { keys: ['p'], label: 'Open the pull request' },
    ],
  },
  {
    // Discard has no key: it deletes work, so it takes the drawer's two steps.
    title: 'Run actions',
    items: [
      { keys: ['s'], label: 'Stop the selected run' },
      { keys: ['r'], label: 'Retry it' },
      { keys: ['C'], label: 'Continue it' },
      { keys: ['x'], label: 'Resolve it' },
    ],
  },
  {
    title: 'Triage mode',
    items: [
      { keys: ['t'], label: 'Open triage, on Needs attention' },
      { keys: ['c'], label: 'Continue, with the note if typed' },
      { keys: ['r'], label: 'Retry' },
      { keys: ['e'], label: 'Resolve' },
      { keys: ['x'], label: 'Discard, after you confirm' },
      { keys: ['n', 'p'], label: 'Skip to the next run, back' },
      { keys: ['Esc'], label: 'Leave triage' },
    ],
  },
  {
    title: 'Dashboard',
    items: [
      { keys: ['t'], label: 'Cycle appearance, outside Needs attention' },
      { keys: ['n'], label: 'Notifications on or off' },
      { keys: ['m'], label: 'Sound on or off' },
      { keys: ['b'], label: 'Collapse or expand the projects rail' },
      { keys: ['.'], label: 'Actions for the focused project card' },
      { keys: ['?'], label: 'Show these shortcuts' },
    ],
  },
];
