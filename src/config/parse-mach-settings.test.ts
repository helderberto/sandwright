import { parseSettings } from './parse-settings.ts';
import { resolveSettings } from './resolve-settings.ts';

const FILE = 'config.json';

const resolved = (raw: Record<string, unknown>) =>
  resolveSettings({ machine: parseSettings({ file: FILE, raw }), project: undefined });

const resolvedWithBoth = (raw: Record<string, unknown>) => {
  const layer = parseSettings({ file: FILE, raw });
  return resolveSettings({ machine: layer, project: layer });
};

describe('sandbox.mach', () => {
  it('registers and looks up nothing by default', () => {
    expect(resolved({}).sandbox).toEqual({ mach: { register: [], lookup: [] } });
  });

  it('takes the Mach names to register and look up', () => {
    expect(
      resolvedWithBoth({
        sandbox: {
          mach: {
            register: ['org.chromium.Chromium.rendezvous.*'],
            lookup: ['com.apple.FSEvents'],
          },
        },
      }).sandbox,
    ).toEqual({
      mach: { register: ['org.chromium.Chromium.rendezvous.*'], lookup: ['com.apple.FSEvents'] },
    });
  });

  it('opens nothing from the machine file alone', () => {
    expect(
      resolved({ sandbox: { mach: { lookup: ['com.apple.FSEvents'] } } }).sandbox.mach.lookup,
    ).toEqual([]);
  });

  it.each(['*', 'a"b', 'a(b', 'a)b', 'a b', 'a*b', ''])('refuses the name %j', (name) => {
    const parse = (key: 'register' | 'lookup') => () =>
      parseSettings({ file: FILE, raw: { sandbox: { mach: { [key]: [name] } } } });

    expect(parse('register')).toThrow(/sandbox.mach.register\[0\] must be/);
    expect(parse('lookup')).toThrow(/sandbox.mach.lookup\[0\] must be/);
  });

  it('refuses a name that is not text', () => {
    expect(() =>
      parseSettings({ file: FILE, raw: { sandbox: { mach: { lookup: [5] } } } }),
    ).toThrow(/sandbox.mach.lookup\[0\] must be/);
  });
});
