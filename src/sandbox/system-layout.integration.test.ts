import { mkdir, symlink, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from './temp-dir.ts';
import { probeSystem } from './system-layout.ts';

describe('probeSystem on the real root', () => {
  it('names absolute paths', async () => {
    const layout = await probeSystem();

    layout.dirs.forEach((dir) => expect(dir.startsWith('/')).toBe(true));
    expect(layout.resolvConfTarget?.startsWith('/') ?? true).toBe(true);
  });
});

describe('probeSystem', () => {
  it('binds real folders and recreates symlinked ones', async ({ tempDir }) => {
    await mkdir(join(tempDir, 'usr/bin'), { recursive: true });
    await mkdir(join(tempDir, 'etc'));
    await symlink('usr/bin', join(tempDir, 'bin'));

    const layout = await probeSystem(tempDir);

    expect(layout.dirs).toEqual(['/usr']);
    expect(layout.links).toEqual([{ path: '/bin', target: 'usr/bin' }]);
  });

  it('binds only the allowed /etc entries the host has, never the whole folder', async ({
    tempDir,
  }) => {
    await mkdir(join(tempDir, 'etc/ssl'), { recursive: true });
    await writeFile(join(tempDir, 'etc/passwd'), 'root:x:0:0');
    await writeFile(join(tempDir, 'etc/zzz-secret.env'), 'TOKEN=1');
    await symlink('missing', join(tempDir, 'etc/localtime'));

    const layout = await probeSystem(tempDir);

    expect(layout.dirs).not.toContain('/etc');
    expect(layout.etc).toEqual(['/etc/ssl', '/etc/passwd']);
  });

  it('skips what the host does not have', async ({ tempDir }) => {
    await mkdir(join(tempDir, 'usr'));

    const layout = await probeSystem(tempDir);

    expect(layout.dirs).toEqual(['/usr']);
    expect(layout.links).toEqual([]);
  });

  it('has no resolv.conf target when it stays inside /etc', async ({ tempDir }) => {
    await mkdir(join(tempDir, 'etc'));
    await writeFile(join(tempDir, 'etc/resolv.conf'), 'nameserver 1.1.1.1');

    expect((await probeSystem(tempDir)).resolvConfTarget).toBeNull();
  });

  it('names a resolv.conf target that lies outside /etc', async ({ tempDir }) => {
    await mkdir(join(tempDir, 'etc'));
    await mkdir(join(tempDir, 'mnt/wsl'), { recursive: true });
    await writeFile(join(tempDir, 'mnt/wsl/resolv.conf'), 'nameserver 1.1.1.1');
    await symlink('../mnt/wsl/resolv.conf', join(tempDir, 'etc/resolv.conf'));

    expect((await probeSystem(tempDir)).resolvConfTarget).toBe('/mnt/wsl/resolv.conf');
  });
});
