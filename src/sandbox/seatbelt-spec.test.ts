import { profileSpecOf } from './seatbelt-spec.ts';
import type { RunSpec } from './types.ts';

const run: RunSpec = {
  worktree: '/var/w',
  env: {},
  network: { mode: 'observe', allow: [] },
  limits: {},
  argv: ['true'],
  readOnly: ['/opt/tools'],
  writable: ['/var/r/.git/objects'],
  writableFiles: ['/var/r/.git/refs/heads/b'],
  protectedPaths: ['/var/w/.git'],
  pathDirs: [],
};

const box = { home: '/var/b/home', tmp: '/var/b/tmp', bin: '/var/b/bin' };

// Seatbelt matches real paths: /var is /private/var.
const real = (path: string) => (path.startsWith('/var') ? `/private${path}` : path);

describe('profileSpecOf', () => {
  it('masks the nested .git paths it is given, by real path', () => {
    expect(
      profileSpecOf({
        run,
        box,
        developerDir: null,
        real,
        proxyPort: 4123,
        masked: ['/var/t/plugins/x/.git'],
      }).masked,
    ).toEqual(['/private/var/t/plugins/x/.git']);
  });

  it('writes the private home and tmp, the worktree and the extra roots, by real path', () => {
    expect(
      profileSpecOf({ run, box, developerDir: null, real, proxyPort: 4123, masked: [] }).writable,
    ).toEqual([
      '/private/var/b/home',
      '/private/var/b/tmp',
      '/private/var/w',
      '/private/var/r/.git/objects',
    ]);
  });

  it('writes the single files by real path', () => {
    expect(
      profileSpecOf({ run, box, developerDir: null, real, proxyPort: 4123, masked: [] })
        .writableFiles,
    ).toEqual(['/private/var/r/.git/refs/heads/b']);
  });

  it('reads the private bin, the read-only folders and the developer folder', () => {
    expect(
      profileSpecOf({
        run,
        box,
        developerDir: '/Library/Developer/CommandLineTools',
        real,
        proxyPort: 4123,
      }).readOnly,
    ).toEqual(['/opt/tools', '/private/var/b/bin', '/Library/Developer/CommandLineTools']);
  });

  it('reads the app bundle and license record of a full Xcode, which its tools check before running', () => {
    expect(
      profileSpecOf({
        run,
        box,
        developerDir: '/Applications/Xcode.app/Contents/Developer',
        real,
        proxyPort: 4123,
      }).readOnly,
    ).toEqual([
      '/opt/tools',
      '/private/var/b/bin',
      '/Applications/Xcode.app/Contents/Developer',
      '/Applications/Xcode.app/Contents',
      '/Library/Preferences/com.apple.dt.Xcode.plist',
    ]);
  });

  it('keeps protected paths by real path and opens no Mach service', () => {
    expect(
      profileSpecOf({ run, box, developerDir: null, real, proxyPort: 4123, masked: [] }),
    ).toMatchObject({
      protectedPaths: ['/private/var/w/.git'],
      machServices: [],
      network: { kind: 'loopback', port: 4123 },
    });
  });

  it('takes the Mach names to look up and register from the run, none by default', () => {
    const mach = { register: ['org.a.*'], lookup: ['com.apple.FSEvents'] };
    const of = (network: RunSpec['network']) =>
      profileSpecOf({ run: { ...run, network }, box, developerDir: null, real, proxyPort: 4123 });

    expect(of({ mode: 'observe', allow: [], mach })).toMatchObject({
      machServices: ['com.apple.FSEvents'],
      machRegister: ['org.a.*'],
    });
    expect(of({ mode: 'observe', allow: [] })).toMatchObject({
      machServices: [],
      machRegister: [],
    });
  });

  it('takes the IOKit classes from the run, none by default', () => {
    const of = (network: RunSpec['network']) =>
      profileSpecOf({ run: { ...run, network }, box, developerDir: null, real, proxyPort: 4123 });

    expect(of({ mode: 'observe', allow: [], iokit: ['RootDomainUserClient'] })).toMatchObject({
      iokitClasses: ['RootDomainUserClient'],
    });
    expect(of({ mode: 'observe', allow: [] })).toMatchObject({ iokitClasses: [] });
  });

  it('takes the host ports from the run, none by default', () => {
    const open = (hostPorts?: readonly number[]) =>
      profileSpecOf({
        run: { ...run, network: { mode: 'observe', allow: [], hostPorts } },
        box,
        developerDir: null,
        real,
        proxyPort: 4123,
      }).hostPorts;

    expect(open([5432])).toEqual([5432]);
    expect(open()).toEqual([]);
  });

  it('refuses a run that has no proxy port', () => {
    expect(() => profileSpecOf({ run, box, developerDir: null, real, proxyPort: null })).toThrow(
      /proxy/,
    );
  });
});
