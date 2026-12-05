import type { RunTab } from './runs';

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
  | 'help';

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
  f: 'follow',
  c: 'copy-branch',
  p: 'open-pr',
  t: 'cycle-theme',
  n: 'toggle-notifications',
  m: 'toggle-sound',
  '?': 'help',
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
    title: 'Filter',
    items: [
      { keys: ['/'], label: 'Search' },
      { keys: ['1', '2', '3', '4'], label: 'All, Running, Finished, Needs attention' },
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
    title: 'Dashboard',
    items: [
      { keys: ['t'], label: 'Cycle appearance: System, Light, Dark' },
      { keys: ['n'], label: 'Notifications on or off' },
      { keys: ['m'], label: 'Sound on or off' },
      { keys: ['?'], label: 'Show these shortcuts' },
    ],
  },
];
