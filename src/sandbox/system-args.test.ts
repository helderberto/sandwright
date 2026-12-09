import { systemArgs } from './system-args.ts';

describe('systemArgs', () => {
  it('binds each system folder read-only', () => {
    expect(
      systemArgs({ dirs: ['/usr', '/lib'], etc: ['/etc/ssl'], links: [], resolvConfTarget: null }),
    ).toEqual([
      '--ro-bind',
      '/usr',
      '/usr',
      '--ro-bind',
      '/lib',
      '/lib',
      '--ro-bind',
      '/etc/ssl',
      '/etc/ssl',
    ]);
  });

  it('recreates a merged-/usr symlink instead of binding it', () => {
    expect(
      systemArgs({
        dirs: ['/usr'],
        etc: [],
        links: [
          { path: '/bin', target: 'usr/bin' },
          { path: '/lib64', target: 'usr/lib64' },
        ],
        resolvConfTarget: null,
      }),
    ).toEqual([
      '--ro-bind',
      '/usr',
      '/usr',
      '--symlink',
      'usr/bin',
      '/bin',
      '--symlink',
      'usr/lib64',
      '/lib64',
    ]);
  });

  it('binds a resolv.conf target outside /etc on its own', () => {
    expect(
      systemArgs({
        dirs: [],
        etc: ['/etc/resolv.conf'],
        links: [],
        resolvConfTarget: '/mnt/wsl/resolv.conf',
      }),
    ).toEqual([
      '--ro-bind',
      '/etc/resolv.conf',
      '/etc/resolv.conf',
      '--ro-bind',
      '/mnt/wsl/resolv.conf',
      '/mnt/wsl/resolv.conf',
    ]);
  });
});
