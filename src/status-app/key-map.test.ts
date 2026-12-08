import { activeBindings, eventForKey, KEY_MAP } from './key-map.ts';

const WIDE = { overlay: null, focus: 'runs', width: 120, open: false } as const;
const NARROW = { ...WIDE, width: 80 };

describe('eventForKey', () => {
  it('maps a key to its event where it works', () => {
    expect(eventForKey({ state: WIDE, name: 'j' })).toEqual({ type: 'move', by: 1 });
    expect(eventForKey({ state: WIDE, name: '4' })).toEqual({ type: 'tab', tab: 'attention' });
  });

  it('gives nothing for a key outside its scope or layout', () => {
    expect(eventForKey({ state: WIDE, name: 'p' })).toBeNull();
    expect(eventForKey({ state: NARROW, name: 'tab' })).toBeNull();
    expect(eventForKey({ state: { ...WIDE, overlay: 'search' }, name: 'q' })).toBeNull();
  });

  it('gives p in the narrow layout', () => {
    expect(eventForKey({ state: NARROW, name: 'p' })).toEqual({ type: 'picker' });
  });
});

describe('activeBindings', () => {
  it('lists what works in the help overlay', () => {
    expect(activeBindings({ ...WIDE, overlay: 'help' }).map(({ label }) => label)).toEqual([
      'esc',
      '?',
      'q',
    ]);
  });

  it('never binds one key twice in one place', () => {
    const scopes = ['projects', 'runs', 'picker', 'help', 'search'] as const;
    const clashes = scopes.flatMap((scope) =>
      [80, 120].flatMap((width) => {
        const names = activeBindings({
          overlay: scope === 'projects' || scope === 'runs' ? null : scope,
          focus: scope === 'projects' ? 'projects' : 'runs',
          width,
          open: true,
        }).flatMap((binding) => binding.keys.map((key) => key.name));
        return names.filter((name, i) => names.indexOf(name) !== i);
      }),
    );

    expect(clashes).toEqual([]);
    expect(KEY_MAP.length).toBeGreaterThan(0);
  });
});
