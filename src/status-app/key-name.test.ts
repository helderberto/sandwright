import type { Key } from 'ink';

import { keyName } from './key-name.ts';

const NO_KEY = {
  upArrow: false,
  downArrow: false,
  return: false,
  escape: false,
  tab: false,
  backspace: false,
  delete: false,
  pageUp: false,
  pageDown: false,
} as Key;

describe('keyName', () => {
  it('names the keys the key map binds', () => {
    expect(keyName({ input: '', key: { ...NO_KEY, return: true } })).toBe('enter');
    expect(keyName({ input: '', key: { ...NO_KEY, tab: true } })).toBe('tab');
    expect(keyName({ input: '', key: { ...NO_KEY, escape: true } })).toBe('escape');
    expect(keyName({ input: '', key: { ...NO_KEY, upArrow: true } })).toBe('up');
    expect(keyName({ input: '', key: { ...NO_KEY, downArrow: true } })).toBe('down');
    expect(keyName({ input: '', key: { ...NO_KEY, delete: true } })).toBe('backspace');
    expect(keyName({ input: '', key: { ...NO_KEY, pageUp: true } })).toBe('pageup');
    expect(keyName({ input: '', key: { ...NO_KEY, pageDown: true } })).toBe('pagedown');
  });

  it('gives the character typed otherwise', () => {
    expect(keyName({ input: 'j', key: NO_KEY })).toBe('j');
  });
});
