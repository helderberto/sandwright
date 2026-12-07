import type { KeyInput } from './shortcuts';
import type { QuickAction } from './quick-actions';

export type TriageMove = QuickAction | 'next' | 'previous';

const KEYS: Readonly<Record<string, TriageMove>> = {
  c: 'continue',
  r: 'retry',
  e: 'resolve',
  x: 'discard',
  n: 'next',
  p: 'previous',
};

export const triageKey = (input: Omit<KeyInput, 'onControl'>): TriageMove | null => {
  if (input.typing || input.ctrlKey || input.metaKey || input.altKey) {
    return null;
  }
  return Object.hasOwn(KEYS, input.key) ? (KEYS[input.key] ?? null) : null;
};
