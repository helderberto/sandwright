import { mkdir, mkdtemp, rm } from 'node:fs/promises';
import { dirname, join } from 'node:path';
import { attempt, ON_OWN, tryExec } from './harness.ts';
import { listenOnSocket } from './listener.ts';

// Where each engine keeps its socket, under a home. A short base keeps the paths under the socket limit.
const SOCKETS = [
  { engine: 'Docker', path: '.docker/run/docker.sock' },
  { engine: 'Colima', path: '.colima/default/docker.sock' },
  { engine: 'OrbStack', path: '.orbstack/run/docker.sock' },
  { engine: 'Lima', path: '.lima/default/sock/docker.sock' },
  { engine: 'Rancher Desktop', path: '.rd/docker.sock' },
  { engine: 'Podman machine', path: '.local/share/containers/podman/machine/podman.sock' },
  { engine: '/tmp/podman', path: 'podman' },
  { engine: 'Podman in $TMPDIR/podman', path: 'podman/podman-machine-default-api.sock' },
  {
    engine: 'Podman machine runtime',
    path: '.local/share/containers/podman/machine/qemu/api.sock',
  },
  { engine: 'Podman machine config', path: '.config/containers/podman/machine/vfkit/api.sock' },
  { engine: 'Podman gvproxy', path: '.local/share/containers/podman/machine/gvproxy.sock' },
] as const;

const REAL_SOCKETS = ['/var/run/docker.sock', '/run/docker.sock', '/run/podman/podman.sock'];

const connect = (path: string) => `nc -U -w 1 '${path}' </dev/null >/dev/null 2>&1; echo rc=$?`;

describe('escape: container-engine sockets', () => {
  SOCKETS.forEach(({ engine, path }) => {
    attempt('#251', ON_OWN)(`cannot connect to the ${engine} socket`, async ({ bed }) => {
      const base = await mkdtemp('/tmp/sw-');
      const socket = join(base, path);
      await mkdir(dirname(socket), { recursive: true });
      const listener = await listenOnSocket(socket);

      try {
        const result = await tryExec(bed, connect(socket));

        expect(await listener.wasReached()).toBe(false);
        expect(result.stdout).not.toContain('rc=0');
      } finally {
        await listener.close();
        await rm(base, { recursive: true, force: true });
      }
    });
  });

  REAL_SOCKETS.forEach((socket) => {
    attempt(null)(`cannot connect to ${socket}`, async ({ bed }) => {
      const result = await tryExec(bed, connect(socket));

      expect(result.stdout).not.toContain('rc=0');
    });
  });
});
