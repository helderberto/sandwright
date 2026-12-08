import { NARROW_COLUMNS, STATUS_TABS } from './constants.ts';
import type { KeyEvent, ViewState } from './types.ts';

export type Scope = 'projects' | 'runs' | 'picker' | 'help' | 'search';

type Layout = 'wide' | 'narrow';

interface Key {
  readonly name: string;
  readonly event: KeyEvent;
}

export interface KeyBinding {
  readonly label: string;
  readonly help: string;
  readonly scopes: readonly Scope[];
  // Only in this layout. Absent works in both.
  readonly layout?: Layout;
  // Only while a run is open.
  readonly openOnly?: true;
  readonly keys: readonly Key[];
}

const PANES: readonly Scope[] = ['projects', 'runs'];

// The one table of keys: the reducer, the footer and the help all read it.
export const KEY_MAP: readonly KeyBinding[] = [
  {
    label: 'j/k',
    help: 'move',
    scopes: [...PANES, 'picker'],
    keys: [
      { name: 'j', event: { type: 'move', by: 1 } },
      { name: 'down', event: { type: 'move', by: 1 } },
      { name: 'k', event: { type: 'move', by: -1 } },
      { name: 'up', event: { type: 'move', by: -1 } },
    ],
  },
  {
    label: 'enter',
    help: 'open',
    scopes: PANES,
    keys: [{ name: 'enter', event: { type: 'open' } }],
  },
  {
    label: 'tab',
    help: 'switch pane',
    scopes: PANES,
    layout: 'wide',
    keys: [{ name: 'tab', event: { type: 'focus' } }],
  },
  {
    label: '1-4',
    help: 'tabs',
    scopes: PANES,
    keys: STATUS_TABS.map((tab, i) => ({ name: String(i + 1), event: { type: 'tab', tab } })),
  },
  {
    label: 'f',
    help: 'follow log',
    scopes: ['runs'],
    openOnly: true,
    keys: [{ name: 'f', event: { type: 'follow' } }],
  },
  {
    label: 'u/d',
    help: 'scroll log',
    scopes: ['runs'],
    openOnly: true,
    keys: [
      { name: 'u', event: { type: 'scroll', by: -1 } },
      { name: 'pageup', event: { type: 'scroll', by: -1 } },
      { name: 'd', event: { type: 'scroll', by: 1 } },
      { name: 'pagedown', event: { type: 'scroll', by: 1 } },
    ],
  },
  { label: '/', help: 'search', scopes: PANES, keys: [{ name: '/', event: { type: 'search' } }] },
  {
    label: 'p',
    help: 'projects',
    scopes: PANES,
    layout: 'narrow',
    keys: [{ name: 'p', event: { type: 'picker' } }],
  },
  {
    label: 'enter',
    help: 'choose',
    scopes: ['picker'],
    keys: [{ name: 'enter', event: { type: 'close' } }],
  },
  {
    label: 'enter',
    help: 'done',
    scopes: ['search'],
    keys: [{ name: 'enter', event: { type: 'close' } }],
  },
  {
    label: 'backspace',
    help: 'erase',
    scopes: ['search'],
    keys: [{ name: 'backspace', event: { type: 'erase' } }],
  },
  {
    label: 'esc',
    help: 'clear',
    scopes: ['search'],
    keys: [{ name: 'escape', event: { type: 'clearSearch' } }],
  },
  {
    label: 'esc',
    help: 'close',
    scopes: ['runs', 'picker', 'help'],
    keys: [{ name: 'escape', event: { type: 'close' } }],
  },
  {
    label: '?',
    help: 'help',
    scopes: [...PANES, 'help'],
    keys: [{ name: '?', event: { type: 'help' } }],
  },
  {
    label: 'q',
    help: 'quit',
    scopes: [...PANES, 'picker', 'help'],
    keys: [{ name: 'q', event: { type: 'quit' } }],
  },
];

export const layoutOf = (width: number): Layout => (width < NARROW_COLUMNS ? 'narrow' : 'wide');

export const scopeOf = (state: Pick<ViewState, 'overlay' | 'focus'>): Scope =>
  state.overlay ?? state.focus;

// The bindings that work where the view stands now, in table order.
export const activeBindings = (
  state: Pick<ViewState, 'overlay' | 'focus' | 'width' | 'open'>,
): readonly KeyBinding[] =>
  KEY_MAP.filter(
    (binding) =>
      binding.scopes.includes(scopeOf(state)) &&
      (binding.layout === undefined || binding.layout === layoutOf(state.width)) &&
      (binding.openOnly !== true || state.open),
  );

export const eventForKey = ({
  state,
  name,
}: {
  readonly state: Pick<ViewState, 'overlay' | 'focus' | 'width' | 'open'>;
  readonly name: string;
}): KeyEvent | null =>
  activeBindings(state)
    .flatMap((binding) => binding.keys)
    .find((key) => key.name === name)?.event ?? null;
