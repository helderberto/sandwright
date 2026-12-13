import { buildArgs } from './build-args.ts';
import type { StagedFolder } from './stage-files.ts';
import type { RunSpec, SystemLayout } from './types.ts';

const spec: RunSpec = {
  worktree: '/w/a',
  env: { A: '1' },
  network: { mode: 'observe', allow: [] },
  limits: {},
  argv: ['echo', 'hi there'],
  readOnly: ['/opt/tool'],
  writable: ['/r/.git/objects'],
  protectedPaths: [],
  pathDirs: ['/opt/tool/bin'],
};
const layout: SystemLayout = {
  dirs: ['/usr'],
  etc: ['/etc/ssl'],
  links: [{ path: '/bin', target: 'usr/bin' }],
  resolvConfTarget: null,
};
const box = { home: '/p/home', tmp: '/p/tmp', bin: '/p/bin' };

const args = (overrides: Partial<RunSpec> = {}, staged: readonly StagedFolder[] = []) =>
  buildArgs({ spec: { ...spec, ...overrides }, layout, box, socket: null, staged });

const has = (list: readonly string[], ...run: string[]) =>
  list.some((_, index) => run.every((part, offset) => list[index + offset] === part));

describe('buildArgs', () => {
  it('masks a nested .git folder with an empty tmpfs, after the read-only mount that holds it', () => {
    const list = buildArgs({
      spec,
      layout,
      box,
      socket: null,
      masked: [{ path: '/opt/tool/plugins/x/.git', directory: true }],
    });

    expect(has(list, '--tmpfs', '/opt/tool/plugins/x/.git')).toBe(true);
    expect(list.indexOf('/opt/tool/plugins/x/.git')).toBeGreaterThan(list.indexOf('/opt/tool'));
  });

  it('makes the empty tmpfs of a masked .git folder read-only', () => {
    const list = buildArgs({
      spec,
      layout,
      box,
      socket: null,
      masked: [{ path: '/opt/tool/plugins/x/.git', directory: true }],
    });

    expect(
      has(list, '--tmpfs', '/opt/tool/plugins/x/.git', '--remount-ro', '/opt/tool/plugins/x/.git'),
    ).toBe(true);
  });

  it('puts every mask after every bind, so no writable bind can cover one', () => {
    const list = buildArgs({
      spec,
      layout,
      box,
      socket: '/p/proxy.sock',
      staged: [{ dir: '/p/stage/0', parent: '/opt/tool/plugins/x' }],
      masked: [{ path: '/opt/tool/plugins/x/.git', directory: true }],
    });

    const mask = list.indexOf('--remount-ro');
    const lastBind = list.map((arg) => arg === '--bind').lastIndexOf(true);
    expect(mask).toBeGreaterThan(lastBind);
    expect(mask).toBeGreaterThan(list.lastIndexOf('--ro-bind'));
  });

  it('masks a nested .git file with an empty file', () => {
    const list = buildArgs({
      spec,
      layout,
      box,
      socket: null,
      masked: [{ path: '/opt/tool/x/.git', directory: false }],
    });

    expect(has(list, '--ro-bind', '/dev/null', '/opt/tool/x/.git')).toBe(true);
  });

  it('binds a staged folder over its parent, after the read-only git folder', () => {
    const list = args({ readOnly: ['/r/.git'] }, [
      { dir: '/p/stage/0', parent: '/r/.git/refs/heads/sandwright' },
    ]);

    expect(has(list, '--bind', '/p/stage/0', '/r/.git/refs/heads/sandwright')).toBe(true);
    expect(list.indexOf('/p/stage/0')).toBeGreaterThan(list.indexOf('/r/.git'));
    expect(
      has(list, '--bind', '/r/.git/refs/heads/sandwright', '/r/.git/refs/heads/sandwright'),
    ).toBe(false);
  });

  it('unshares everything, shares the network of a spec with no socket, and dies with the parent', () => {
    const list = args();

    expect(list.slice(0, 4)).toEqual([
      '--unshare-all',
      '--share-net',
      '--die-with-parent',
      '--new-session',
    ]);
  });

  it('binds the system read-only and a fresh /proc, /dev and /tmp', () => {
    const list = args();

    expect(has(list, '--ro-bind', '/usr', '/usr')).toBe(true);
    expect(has(list, '--ro-bind', '/etc/ssl', '/etc/ssl')).toBe(true);
    expect(has(list, '--ro-bind', '/etc', '/etc')).toBe(false);
    expect(has(list, '--symlink', 'usr/bin', '/bin')).toBe(true);
    expect(has(list, '--proc', '/proc')).toBe(true);
    expect(has(list, '--dev', '/dev')).toBe(true);
    expect(has(list, '--tmpfs', '/tmp')).toBe(true);
  });

  it('binds toolchain read-only, and the worktree and writable paths read-write', () => {
    const list = args();

    expect(has(list, '--ro-bind', '/opt/tool', '/opt/tool')).toBe(true);
    expect(has(list, '--bind', '/w/a', '/w/a')).toBe(true);
    expect(has(list, '--bind', '/r/.git/objects', '/r/.git/objects')).toBe(true);
  });

  it('gives the private home and tmp, and the bin read-only', () => {
    const list = args();

    expect(has(list, '--bind', '/p/home', '/p/home')).toBe(true);
    expect(has(list, '--bind', '/p/tmp', '/p/tmp')).toBe(true);
    expect(has(list, '--ro-bind', '/p/bin', '/p/bin')).toBe(true);
  });

  it('keeps every env value out of the argv, which the host process list shows', () => {
    const list = args({ env: { TOKEN: 'sekret-value' } });

    expect(list.join(' ')).not.toContain('sekret-value');
    expect(list).not.toContain('--setenv');
  });

  it('starts in the worktree and runs the command after the watcher', () => {
    const list = args();
    const split = list.indexOf('--');

    expect(has(list, '--chdir', '/w/a')).toBe(true);
    expect(list.slice(split + 1, split + 3)).toEqual(['sh', '-c']);
    expect(list.slice(-3)).toEqual(['sandbox', 'echo', 'hi there']);
  });

  it('puts the protected paths after the writable binds that hold them', () => {
    const list = args({ protectedPaths: ['/w/a/.git'] });

    expect(list.lastIndexOf('/w/a/.git')).toBeGreaterThan(list.indexOf('--bind'));
    expect(has(list, '--ro-bind', '/w/a/.git', '/w/a/.git')).toBe(true);
  });
});

describe('buildArgs, locked', () => {
  const socket = '/p/net/proxy-0.sock';
  const locked = buildArgs({
    spec: { ...spec, network: { mode: 'enforce', allow: ['a.com'] } },
    layout,
    box,
    socket,
  });

  it('leaves the network unshared, so the sandbox has none of its own', () => {
    expect(locked).toContain('--unshare-all');
    expect(locked).not.toContain('--share-net');
  });

  it('binds only its own proxy socket, read-only, and starts the bridge before the command', () => {
    const script = locked[locked.indexOf('-c') + 1] ?? '';

    expect(has(locked, '--ro-bind', socket, socket)).toBe(true);
    expect(locked).not.toContain('/p/net');
    expect(script).toContain("node '/p/bin/net-bridge.cjs' 3128 '/p/net/proxy-0.sock'");
    expect(script.endsWith('exec "$@"')).toBe(true);
  });

  it('keeps the host watcher', () => {
    expect(locked[locked.indexOf('-c') + 1]).toContain('kill -KILL -1');
  });
});

describe('buildArgs, locked with host ports', () => {
  const hostSockets = [{ port: 5432, socket: '/p/net/host-5432.sock' }];
  const list = buildArgs({
    spec: { ...spec, network: { mode: 'enforce', allow: [], hostPorts: [5432] } },
    layout,
    box,
    socket: '/p/net/proxy-0.sock',
    hostSockets,
  });
  const script = list[list.indexOf('-c') + 1] ?? '';

  it('binds the socket of each host port, read-only', () => {
    expect(has(list, '--ro-bind', '/p/net/host-5432.sock', '/p/net/host-5432.sock')).toBe(true);
  });

  it('bridges the port on the sandbox loopback before the command, and waits for it', () => {
    expect(script).toContain("node '/p/bin/net-bridge.cjs' 5432 '/p/net/host-5432.sock'");
    expect(script).toContain('/tmp/.sandwright-net-ready-5432');
    expect(script.endsWith('exec "$@"')).toBe(true);
  });

  it('still bridges the proxy', () => {
    expect(script).toContain("node '/p/bin/net-bridge.cjs' 3128 '/p/net/proxy-0.sock'");
  });
});
