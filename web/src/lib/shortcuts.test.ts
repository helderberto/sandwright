import { actionFor, moveCursor, SHORTCUT_GROUPS, stepProject } from './shortcuts';

const press = (key: string, extra: Partial<Parameters<typeof actionFor>[0]> = {}) =>
  actionFor({
    key,
    ctrlKey: false,
    metaKey: false,
    altKey: false,
    typing: false,
    onControl: false,
    ...extra,
  });

describe('actionFor', () => {
  it.each([
    ['j', 'next'],
    ['ArrowDown', 'next'],
    ['k', 'previous'],
    ['ArrowUp', 'previous'],
    ['g', 'first'],
    ['G', 'last'],
    ['Enter', 'open'],
    ['o', 'open'],
    ['/', 'search'],
    ['1', 'tab:all'],
    ['2', 'tab:running'],
    ['3', 'tab:finished'],
    ['4', 'tab:attention'],
    ['5', 'tab:reviews'],
    ['f', 'follow'],
    ['c', 'copy-branch'],
    ['p', 'open-pr'],
    ['t', 'cycle-theme'],
    ['n', 'toggle-notifications'],
    ['m', 'toggle-sound'],
    ['b', 'toggle-rail'],
    ['?', 'help'],
    ['s', 'stop'],
    ['r', 'retry'],
    ['C', 'continue'],
    ['x', 'resolve'],
    ['[', 'previous-project'],
    [']', 'next-project'],
    ['0', 'all-projects'],
  ])('maps %s to %s', (key, action) => {
    expect(press(key)).toBe(action);
  });

  it('ignores keys it does not know', () => {
    expect(press('z')).toBeNull();
    expect(press('6')).toBeNull();
  });

  it('ignores every key while typing', () => {
    expect(press('j', { typing: true })).toBeNull();
    expect(press('/', { typing: true })).toBeNull();
  });

  it('tells c, copy the branch, from C, continue', () => {
    expect(press('c')).toBe('copy-branch');
    expect(press('C')).toBe('continue');
  });

  it('leaves browser shortcuts alone', () => {
    expect(press('c', { ctrlKey: true })).toBeNull();
    expect(press('t', { metaKey: true })).toBeNull();
    expect(press('g', { altKey: true })).toBeNull();
  });

  it('lets Enter press a focused control instead of opening a run', () => {
    expect(press('Enter', { onControl: true })).toBeNull();
    expect(press('o', { onControl: true })).toBe('open');
  });
});

describe('moveCursor', () => {
  const ids = ['a', 'b', 'c'];

  it('starts at the first run when nothing is selected', () => {
    expect(moveCursor({ ids, current: null, action: 'next' })).toBe('a');
    expect(moveCursor({ ids, current: null, action: 'previous' })).toBe('a');
  });

  it('moves one run down and up, stopping at the ends', () => {
    expect(moveCursor({ ids, current: 'a', action: 'next' })).toBe('b');
    expect(moveCursor({ ids, current: 'c', action: 'next' })).toBe('c');
    expect(moveCursor({ ids, current: 'b', action: 'previous' })).toBe('a');
    expect(moveCursor({ ids, current: 'a', action: 'previous' })).toBe('a');
  });

  it('jumps to the first and the last run', () => {
    expect(moveCursor({ ids, current: 'b', action: 'first' })).toBe('a');
    expect(moveCursor({ ids, current: 'b', action: 'last' })).toBe('c');
  });

  it('starts over when the selected run is no longer listed', () => {
    expect(moveCursor({ ids, current: 'gone', action: 'next' })).toBe('a');
  });

  it('selects nothing in an empty list', () => {
    expect(moveCursor({ ids: [], current: null, action: 'last' })).toBeNull();
  });
});

describe('stepProject', () => {
  const repos = ['/code/a', '/code/b', '/code/c'];

  it('steps from all projects to the first, and back', () => {
    expect(stepProject({ repos, current: null, step: 'next' })).toBe('/code/a');
    expect(stepProject({ repos, current: '/code/a', step: 'previous' })).toBeNull();
  });

  it('steps to the next and the previous project, stopping at the ends', () => {
    expect(stepProject({ repos, current: '/code/a', step: 'next' })).toBe('/code/b');
    expect(stepProject({ repos, current: '/code/c', step: 'next' })).toBe('/code/c');
    expect(stepProject({ repos, current: '/code/c', step: 'previous' })).toBe('/code/b');
    expect(stepProject({ repos, current: null, step: 'previous' })).toBeNull();
  });

  it('starts from all projects when the current one is not listed', () => {
    expect(stepProject({ repos, current: '/code/gone', step: 'next' })).toBe('/code/a');
  });

  it('stays on all projects with none listed', () => {
    expect(stepProject({ repos: [], current: null, step: 'next' })).toBeNull();
  });
});

describe('SHORTCUT_GROUPS', () => {
  it('lists every key it maps', () => {
    const listed = SHORTCUT_GROUPS.flatMap((group) => group.items.flatMap((item) => item.keys));

    expect(listed).toEqual(
      expect.arrayContaining(['j', 'k', 'g', 'G', 'Enter', '/', '1', '?', 't', 'n', 'm', 'b']),
    );
  });

  it('lists the project keys', () => {
    const group = SHORTCUT_GROUPS.find(({ title }) => title === 'Projects');

    expect(group?.items.map((item) => [item.keys, item.label])).toEqual([
      [['[', ']'], 'Previous project, next project'],
      [['0'], 'All projects'],
    ]);
  });

  it('lists the run action keys', () => {
    const group = SHORTCUT_GROUPS.find(({ title }) => title === 'Run actions');

    expect(group?.items.map((item) => [item.keys, item.label])).toEqual([
      [['s'], 'Stop the selected run'],
      [['r'], 'Retry it'],
      [['C'], 'Continue it'],
      [['x'], 'Resolve it'],
    ]);
  });

  it('lists the palette and the go-to keys', () => {
    const group = SHORTCUT_GROUPS.find(({ title }) => title === 'Go to');

    expect(group?.items.map((item) => [item.keys, item.label])).toEqual([
      [['⌘K', 'Ctrl K'], 'Command palette'],
      [['g', 'r'], 'Runs'],
      [['g', 'p'], 'Projects'],
      [['g', 'a'], 'Needs attention'],
    ]);
  });
});
