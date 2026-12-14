import { buildProfile } from './seatbelt-profile.ts';
import type { ProfileSpec } from './seatbelt-types.ts';

const spec = (over: Partial<ProfileSpec> = {}): ProfileSpec => ({
  writable: ['/w/a', '/r/.git/worktrees/a'],
  writableFiles: [],
  readOnly: ['/opt/tools'],
  protectedPaths: ['/r/.git/worktrees/a/HEAD', '/w/a/.git'],
  masked: [],
  machServices: [],
  machRegister: [],
  iokitClasses: [],
  network: { kind: 'loopback', port: 4123 },
  hostPorts: [],
  ...over,
});

const lines = (text: string) => text.split('\n');

describe('buildProfile', () => {
  it('denies reading a nested .git, by parameter, after every allow', () => {
    const { text, params } = buildProfile(spec({ masked: ['/opt/tools/plugins/x/.git'] }));
    const rules = lines(text);

    expect(params.G0).toBe('/opt/tools/plugins/x/.git');
    expect(text).not.toContain('/opt/tools/plugins');
    expect(rules).toContain('(deny file-read* (subpath (param "G0")))');
    expect(rules.indexOf('(deny file-read* (subpath (param "G0")))')).toBeGreaterThan(
      rules.lastIndexOf('(allow file-read* (subpath (param "R0")))'),
    );
  });

  it('denies by default', () => {
    expect(lines(buildProfile(spec()).text)[1]).toBe('(deny default)');
  });

  it('passes each path as a parameter, never in the text', () => {
    const { text, params } = buildProfile(spec());

    expect(Object.values(params)).toEqual(
      expect.arrayContaining(['/w/a', '/r/.git/worktrees/a', '/opt/tools', '/w/a/.git']),
    );
    ['/w/a', '/r/.git', '/opt/tools'].forEach((path) => {
      expect(text).not.toContain(path);
    });
    expect(text).toContain('(allow file-write* (subpath (param "W0")))');
    expect(text).toContain('(allow file-read* (subpath (param "R0")))');
  });

  it('writes a single file and its .lock, never the folder around them', () => {
    const { text, params } = buildProfile(spec({ writableFiles: ['/r/.git/refs/heads/a/b'] }));

    expect(params.F0).toBe('/r/.git/refs/heads/a/b');
    expect(params.L0).toBe('/r/.git/refs/heads/a/b.lock');
    expect(text).toContain('(allow file-write* (literal (param "F0")) (literal (param "L0")))');
    expect(text).not.toContain('/r/.git');
  });

  it('reads the few /etc files tools need, never the whole of it', () => {
    const { text } = buildProfile(spec());

    expect(text).toContain('(subpath "/private/etc/ssl")');
    expect(text).toContain('(subpath "/private/etc/passwd")');
    expect(text).not.toContain('(subpath "/private/etc")');
    expect(text).not.toContain('(subpath "/etc")');
  });

  it('keeps a hostile folder name out of the rules', () => {
    const hostile = '/w/")) (allow file-write* (subpath "/"';

    const { text, params } = buildProfile(spec({ writable: [hostile], protectedPaths: [] }));

    expect(text).not.toContain('allow file-write* (subpath "/"');
    expect(params.W0).toBe(hostile);
  });

  it('puts every deny after the last allow', () => {
    const rules = lines(buildProfile(spec({ machServices: ['com.apple.x'] })).text).filter(
      (line) => line.startsWith('(allow') || line.startsWith('(deny') || line.startsWith(' '),
    );
    const lastAllow = rules.findLastIndex((line) => line.startsWith('(allow'));
    const firstDeny = rules.findIndex((line, index) => index > 0 && line.startsWith('(deny'));

    expect(firstDeny).toBeGreaterThan(lastAllow);
  });

  it('allows only a short sysctl list, with no process table', () => {
    const { text } = buildProfile(spec());

    expect(text).toContain('(sysctl-name "hw.ncpu")');
    expect(text).not.toContain('kern.proc');
  });

  it('reads the routing table sysctls getifaddrs needs, and nothing else under net.', () => {
    const { text } = buildProfile(spec());

    expect(text).toContain('(sysctl-name-prefix "net.routetable")');
    expect(text).not.toContain('(sysctl-name-prefix "net.")');
  });

  it('keeps protected files read-only and their parents from being unlinked', () => {
    const { text, params } = buildProfile(
      spec({
        writable: ['/r/.git/worktrees/a'],
        protectedPaths: ['/r/.git/worktrees/a/sub/HEAD'],
      }),
    );

    expect(text).toContain('(deny file-write* (subpath (param "P0")))');
    expect(text).toContain('(deny file-write-unlink (literal (param "A0")))');
    expect(params.A0).toBe('/r/.git/worktrees/a/sub');
  });

  it('denies container-engine sockets, XPC lookups and fcntl 80 and 110', () => {
    const { text } = buildProfile(spec());

    expect(text).toContain('docker');
    expect(text).toContain('podman');
    expect(text).toContain('(deny mach-lookup (xpc-service-name-prefix ""))');
    expect(text).toContain('(fcntl-command 80)');
    expect(text).toContain('(fcntl-command 110)');
  });

  it('allows no Mach service unless opted in, and names each one by parameter', () => {
    expect(buildProfile(spec()).text).not.toContain('com.apple.fonts');

    const { text, params } = buildProfile(spec({ machServices: ['com.apple.fonts'] }));

    expect(text).toContain('(allow mach-lookup (global-name (param "M0")))');
    expect(params.M0).toBe('com.apple.fonts');
  });

  it('refuses a Mach service name with anything but name characters', () => {
    expect(() => buildProfile(spec({ machServices: ['x") (allow default'] }))).toThrow(
      /Mach service name/,
    );
  });

  it('does not look up FSEvents unless opted in', () => {
    expect(buildProfile(spec()).text).not.toContain('com.apple.FSEvents');
    expect(buildProfile(spec({ machServices: ['com.apple.FSEvents'] })).params.M0).toBe(
      'com.apple.FSEvents',
    );
  });

  it('registers no Mach service unless opted in, and names each one by parameter', () => {
    expect(buildProfile(spec()).text).not.toContain('mach-register');

    const { text, params } = buildProfile(spec({ machRegister: ['org.chromium.rendezvous'] }));

    expect(text).toContain('(allow mach-register (global-name (param "N0")))');
    expect(params.N0).toBe('org.chromium.rendezvous');
  });

  it('matches a name ending in * as a prefix, without the star in the parameter', () => {
    const { text, params } = buildProfile(
      spec({ machRegister: ['org.chromium.Chromium.rendezvous.*'], machServices: ['org.x.*'] }),
    );

    expect(text).toContain('(allow mach-register (global-name-prefix (param "N0")))');
    expect(text).toContain('(allow mach-lookup (global-name-prefix (param "M0")))');
    expect(params.N0).toBe('org.chromium.Chromium.rendezvous.');
  });

  it.each(['*', 'a"b', 'a(b', 'a b', 'a*b', ''])('refuses the registered name %j', (name) => {
    expect(() => buildProfile(spec({ machRegister: [name] }))).toThrow(/Mach service name/);
  });

  it('opens no IOKit user client unless opted in, and names each class by parameter', () => {
    expect(buildProfile(spec()).text).not.toContain('iokit-open');

    const { text, params } = buildProfile(spec({ iokitClasses: ['RootDomainUserClient'] }));

    expect(text).toContain('(allow iokit-open (iokit-user-client-class (param "K0")))');
    expect(params.K0).toBe('RootDomainUserClient');
  });

  it.each(['*', 'Root*', 'a"b', 'a(b', 'a)b', 'a b', ''])('refuses the IOKit class %j', (name) => {
    expect(() => buildProfile(spec({ iokitClasses: [name] }))).toThrow(/IOKit class name/);
  });

  it('allows only one loopback port, a UDP bind on loopback, and no TCP bind or inbound', () => {
    const { text } = buildProfile(spec());

    expect(text).not.toContain('(remote ip))');
    expect(text.match(/network-bind[^\n]*/g)).toEqual(['network-bind (local udp "localhost:*"))']);
    expect(text).not.toContain('network-inbound');
    expect(text).toContain('(allow network-outbound (remote ip "localhost:4123"))');
    expect(text).not.toContain('mDNSResponder');
  });

  it('allows each host port listed, as a loopback outbound rule', () => {
    const { text } = buildProfile(spec({ hostPorts: [5432, 6379] }));

    expect(text).toContain('(allow network-outbound (remote ip "localhost:5432"))');
    expect(text).toContain('(allow network-outbound (remote ip "localhost:6379"))');
    expect(text.match(/network-outbound \(remote ip/g)).toHaveLength(3);
  });

  it('refuses a host port that is not a port', () => {
    expect(() => buildProfile(spec({ hostPorts: [0] }))).toThrow(/port/);
    expect(() => buildProfile(spec({ hostPorts: [1.5] }))).toThrow(/port/);
  });

  it('refuses a root that is relative or is the whole disk', () => {
    expect(() => buildProfile(spec({ writable: ['work'] }))).toThrow(/absolute/);
    expect(() => buildProfile(spec({ readOnly: ['/'] }))).toThrow(/whole disk/);
    expect(() => buildProfile(spec({ writable: ['/w/../etc'] }))).toThrow(/absolute/);
  });

  it('refuses a loopback port that is not a port', () => {
    expect(() => buildProfile(spec({ network: { kind: 'loopback', port: 70000 } }))).toThrow(
      /port/,
    );
  });
});
