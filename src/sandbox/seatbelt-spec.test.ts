import { profileSpecOf } from './seatbelt-spec.ts';
import type { RunSpec } from './types.ts';

const run: RunSpec = {
  worktree: '/var/w',
  env: {},
  network: { mode: 'open' },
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
  it('writes the private home and tmp, the worktree and the extra roots, by real path', () => {
    expect(profileSpecOf({ run, box, developerDir: null, real, proxyPort: null }).writable).toEqual(
      [
        '/private/var/b/home',
        '/private/var/b/tmp',
        '/private/var/w',
        '/private/var/r/.git/objects',
      ],
    );
  });

  it('writes the single files by real path', () => {
    expect(
      profileSpecOf({ run, box, developerDir: null, real, proxyPort: null }).writableFiles,
    ).toEqual(['/private/var/r/.git/refs/heads/b']);
  });

  it('reads the private bin, the read-only folders and the developer folder', () => {
    expect(
      profileSpecOf({
        run,
        box,
        developerDir: '/Library/Developer/CommandLineTools',
        real,
        proxyPort: null,
      }).readOnly,
    ).toEqual(['/opt/tools', '/private/var/b/bin', '/Library/Developer/CommandLineTools']);
  });

  it('keeps protected paths by real path and opens no Mach service or network by default', () => {
    expect(profileSpecOf({ run, box, developerDir: null, real, proxyPort: null })).toMatchObject({
      protectedPaths: ['/private/var/w/.git'],
      machServices: [],
      network: { kind: 'open' },
    });
  });

  it('allows only the proxy port once the run is locked', () => {
    const locked: RunSpec = { ...run, network: { mode: 'enforce', allow: [] } };

    expect(
      profileSpecOf({ run: locked, box, developerDir: null, real, proxyPort: 4123 }).network,
    ).toEqual({ kind: 'loopback', port: 4123 });
  });

  it('refuses a locked run that has no proxy port', () => {
    const locked: RunSpec = { ...run, network: { mode: 'observe', allow: [] } };

    expect(() =>
      profileSpecOf({ run: locked, box, developerDir: null, real, proxyPort: null }),
    ).toThrow(/proxy/);
  });
});
