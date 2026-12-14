import { resolveMach } from './resolve-mach.ts';

describe('resolveMach', () => {
  it('opens the project names the machine allows and drops the rest', () => {
    const result = resolveMach({
      machine: {
        'sandbox.mach.register': ['org.chromium.*'],
        'sandbox.mach.lookup': ['com.apple.FSEvents'],
      },
      project: {
        'sandbox.mach.register': ['org.chromium.Chromium.Rendezvous.1', 'com.evil.svc'],
        'sandbox.mach.lookup': ['com.apple.FSEvents', 'com.apple.other'],
      },
    });

    expect(result.mach).toEqual({
      register: ['org.chromium.Chromium.Rendezvous.1'],
      lookup: ['com.apple.FSEvents'],
    });
    expect(result.dropped).toEqual({
      register: ['com.evil.svc'],
      lookup: ['com.apple.other'],
    });
  });

  it('opens nothing from the machine list alone', () => {
    const result = resolveMach({
      machine: { 'sandbox.mach.lookup': ['com.apple.FSEvents'] },
      project: undefined,
    });

    expect(result.mach).toEqual({ register: [], lookup: [] });
  });

  it('drops everything without a machine allowance', () => {
    const result = resolveMach({
      machine: undefined,
      project: { 'sandbox.mach.lookup': ['com.apple.FSEvents'] },
    });

    expect(result.mach.lookup).toEqual([]);
    expect(result.dropped.lookup).toEqual(['com.apple.FSEvents']);
  });

  it('lets a machine prefix cover a project prefix, never the reverse', () => {
    const result = resolveMach({
      machine: { 'sandbox.mach.register': ['org.chromium.*', 'org.exact.svc'] },
      project: { 'sandbox.mach.register': ['org.chromium.Foo.*', 'org.*', 'org.exact.svc*'] },
    });

    expect(result.mach.register).toEqual(['org.chromium.Foo.*']);
    expect(result.dropped.register).toEqual(['org.*', 'org.exact.svc*']);
  });
});
