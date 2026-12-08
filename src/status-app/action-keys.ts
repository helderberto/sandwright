import type { KeyBinding, RunActionName } from './types.ts';

const act = ({ name, action }: { name: string; action: RunActionName }): KeyBinding => ({
  label: name,
  help: action,
  scopes: ['runs'],
  keys: [{ name, event: { type: 'act', action } }],
});

// Single keys on the selected run. Only discard asks to confirm.
export const ACTION_KEYS: readonly KeyBinding[] = [
  act({ name: 'c', action: 'continue' }),
  act({ name: 'r', action: 'retry' }),
  act({ name: 'e', action: 'resolve' }),
  act({ name: 's', action: 'stop' }),
  act({ name: 'x', action: 'discard' }),
  {
    label: 'n',
    help: 'next that needs you',
    scopes: ['runs'],
    keys: [{ name: 'n', event: { type: 'next' } }],
  },
];

// The note prompt for continue, and the confirm for discard.
export const PROMPT_KEYS: readonly KeyBinding[] = [
  {
    label: 'enter',
    help: 'continue',
    scopes: ['note'],
    keys: [{ name: 'enter', event: { type: 'submit' } }],
  },
  {
    label: 'backspace',
    help: 'erase',
    scopes: ['note'],
    keys: [{ name: 'backspace', event: { type: 'erase' } }],
  },
  {
    label: 'y',
    help: 'discard',
    scopes: ['confirm'],
    keys: [{ name: 'y', event: { type: 'submit' } }],
  },
  {
    label: 'esc',
    help: 'cancel',
    scopes: ['note', 'confirm'],
    keys: [{ name: 'escape', event: { type: 'close' } }],
  },
  {
    label: 'n',
    help: 'cancel',
    scopes: ['confirm'],
    keys: [{ name: 'n', event: { type: 'close' } }],
  },
];
