import type { Key } from 'ink';

const NAMED: readonly (readonly [keyof Key, string])[] = [
  ['return', 'enter'],
  ['tab', 'tab'],
  ['escape', 'escape'],
  ['upArrow', 'up'],
  ['downArrow', 'down'],
  ['backspace', 'backspace'],
  ['delete', 'backspace'],
  ['pageUp', 'pageup'],
  ['pageDown', 'pagedown'],
];

// The name the key map uses for what Ink read: a named key, else the character typed.
export const keyName = ({ input, key }: { readonly input: string; readonly key: Key }): string =>
  NAMED.find(([flag]) => key[flag] === true)?.[1] ?? input;
