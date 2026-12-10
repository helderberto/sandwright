import { ENGINE_SOCKETS } from './seatbelt-constants.ts';

const denied = (path: string) => ENGINE_SOCKETS.some((pattern) => new RegExp(pattern).test(path));

describe('ENGINE_SOCKETS', () => {
  it.each([
    '/var/folders/ab/cd/T/podman/podman-machine-default-api.sock',
    '/private/tmp/podman/podman-machine-default-api.sock',
    '/Users/me/.local/share/containers/podman/machine/qemu/podman.sock',
    '/Users/me/.local/share/containers/podman/machine/gvproxy.sock',
    '/Users/me/.config/containers/podman/machine/vfkit/api.sock',
    '/Users/me/.colima/default/docker.sock',
    '/var/run/docker.sock',
  ])('denies %s', (path) => {
    expect(denied(path)).toBe(true);
  });

  it('leaves an unrelated socket alone', () => {
    expect(denied('/tmp/agent/proxy.sock')).toBe(false);
  });
});
