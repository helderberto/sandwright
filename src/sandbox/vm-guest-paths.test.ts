import { forwardsOf } from './vm-guest-paths.ts';

describe('forwardsOf', () => {
  const base = { boxId: 'b', runId: 'r' };

  it('forwards the proxy, each host port and the alive socket to guest paths of the run', () => {
    const result = forwardsOf({
      ...base,
      proxy: '/mac/proxy.sock',
      hostSockets: [{ port: 5432, socket: '/mac/h.sock' }],
    });
    expect(result.proxy).toBe('/tmp/sw-b-r-proxy.sock');
    expect(result.hostSockets).toEqual([{ port: 5432, socket: '/tmp/sw-b-r-host-5432.sock' }]);
    expect(result.forwards).toEqual([
      { guest: '/tmp/sw-b-r-proxy.sock', host: '/mac/proxy.sock' },
      { guest: '/tmp/sw-b-r-host-5432.sock', host: '/mac/h.sock' },
    ]);
  });

  it('forwards nothing for an open run', () => {
    const result = forwardsOf({ ...base, proxy: null, hostSockets: [] });
    expect(result.proxy).toBeNull();
    expect(result.forwards).toEqual([]);
  });
});
