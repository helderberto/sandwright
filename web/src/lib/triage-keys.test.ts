import { triageKey } from './triage-keys';

const input = (key: string, overrides: { typing?: boolean; ctrlKey?: boolean } = {}) => ({
  key,
  typing: false,
  ctrlKey: false,
  metaKey: false,
  altKey: false,
  ...overrides,
});

describe('triageKey', () => {
  it.each([
    ['c', 'continue'],
    ['r', 'retry'],
    ['e', 'resolve'],
    ['x', 'discard'],
    ['n', 'next'],
    ['p', 'previous'],
  ])('maps %s to %s', (key, move) => {
    expect(triageKey(input(key))).toBe(move);
  });

  it('leaves other keys to the browser', () => {
    expect(triageKey(input('j'))).toBeNull();
    expect(triageKey(input('constructor'))).toBeNull();
  });

  it('leaves keys typed in the note, or held with a modifier', () => {
    expect(triageKey(input('c', { typing: true }))).toBeNull();
    expect(triageKey(input('r', { ctrlKey: true }))).toBeNull();
  });
});
