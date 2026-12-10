import { parseProbe, probeScript } from './vm-probe-script.ts';

const OUTPUT = [
  'os Linux',
  'bwrap bubblewrap 0.12.0',
  'userns-ok',
  'node-ok',
  'scope-ok',
  'dir /usr',
  'link /bin usr/bin',
  'link /lib usr/lib',
  'etc /etc/ssl',
  'etc /etc/hosts',
  'resolv /run/systemd/resolve/stub-resolv.conf',
].join('\n');

describe('parseProbe', () => {
  it('reads the facts of a healthy VM', () => {
    expect(parseProbe(OUTPUT)).toEqual({
      os: 'Linux',
      bwrap: 'bubblewrap 0.12.0',
      usernsError: null,
      node: true,
      scope: true,
      layout: {
        dirs: ['/usr'],
        links: [
          { path: '/bin', target: 'usr/bin' },
          { path: '/lib', target: 'usr/lib' },
        ],
        etc: ['/etc/ssl', '/etc/hosts'],
        resolvConfTarget: '/run/systemd/resolve/stub-resolv.conf',
      },
    });
  });

  it('keeps resolv.conf null when it resolves inside /etc', () => {
    expect(parseProbe('resolv /etc/resolv.conf').layout.resolvConfTarget).toBeNull();
  });

  it('reports a missing bwrap, a refused jail, no node and no scope', () => {
    const facts = parseProbe(
      ['bwrap-missing', 'userns-fail bwrap: No permissions', 'node-missing', 'scope-none'].join(
        '\n',
      ),
    );
    expect(facts).toMatchObject({
      bwrap: null,
      usernsError: 'bwrap: No permissions',
      node: false,
      scope: false,
    });
  });
});

describe('probeScript', () => {
  it('asks for every fact the parser reads', () => {
    const script = probeScript();
    ['uname -s', '--version', 'userns-ok', 'node-ok', 'systemd-run --user', '/etc/ssl'].forEach(
      (part) => {
        expect(script).toContain(part);
      },
    );
  });
});
