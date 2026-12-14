import { parseSettings } from './parse-settings.ts';
import { resolveSettings } from './resolve-settings.ts';

const FILE = 'config.json';

describe('sandbox.iokit', () => {
  it('opens nothing by default', () => {
    expect(resolveSettings({ machine: undefined, project: undefined }).sandbox.iokit).toEqual([]);
  });

  it('opens the class names both files list', () => {
    const layer = parseSettings({
      file: FILE,
      raw: { sandbox: { iokit: ['RootDomainUserClient'] } },
    });

    expect(resolveSettings({ machine: layer, project: layer }).sandbox.iokit).toEqual([
      'RootDomainUserClient',
    ]);
  });

  it('opens nothing from the machine file alone', () => {
    const layer = parseSettings({
      file: FILE,
      raw: { sandbox: { iokit: ['RootDomainUserClient'] } },
    });

    expect(resolveSettings({ machine: layer, project: undefined }).sandbox.iokit).toEqual([]);
  });

  it('sits beside sandbox.mach', () => {
    const layer = parseSettings({
      file: FILE,
      raw: { sandbox: { iokit: ['A'], mach: { lookup: ['b.c'] } } },
    });

    expect(layer).toEqual({ 'sandbox.iokit': ['A'], 'sandbox.mach.lookup': ['b.c'] });
  });

  it('refuses a name with a wildcard', () => {
    expect(() => parseSettings({ file: FILE, raw: { sandbox: { iokit: ['Root*'] } } })).toThrow(
      /sandbox.iokit\[0\] must be/,
    );
  });
});
