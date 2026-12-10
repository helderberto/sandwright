import { deviceFor, requestAccess } from './request-access.ts';

const devices = { devicesFile: '/x/devices.json', pairingFile: '/x/pairing.json' };
const base = { method: 'GET', remoteAddress: '127.0.0.1', port: 4477 };

describe('requestAccess', () => {
  it('takes a localhost request on loopback for this machine', async () => {
    await expect(
      requestAccess({ ...base, headers: { host: 'localhost:4477' }, options: {} }),
    ).resolves.toMatchObject({ refusal: null, local: true, login: null, source: null });
  });

  it('refuses another Host with a bare 403', async () => {
    await expect(
      requestAccess({ ...base, headers: { host: 'evil.example.net:4477' }, options: {} }),
    ).resolves.toMatchObject({ refusal: { status: 403, error: null } });
  });

  it('refuses an unverified request behind a tunnel with 401', async () => {
    const remote = {
      config: { hostname: 'agents.example.com', allow: ['you@example.com'] },
      check: async () => null,
      devices,
    };

    await expect(
      requestAccess({ ...base, headers: { host: 'agents.example.com' }, options: { remote } }),
    ).resolves.toMatchObject({
      refusal: { status: 401, error: 'Unauthorized', reason: 'no identity' },
      local: false,
    });
  });

  it('names the verified identity of a refusal, and the reason', async () => {
    const remote = {
      config: { hostname: 'agents.example.com', allow: ['you@example.com'] },
      check: async () => 'friend@example.com',
      devices,
    };

    await expect(
      requestAccess({ ...base, headers: { host: 'agents.example.com' }, options: { remote } }),
    ).resolves.toMatchObject({
      refusal: { status: 403, reason: 'identity off the list' },
      login: 'friend@example.com',
    });
  });

  it('carries the verified identity of a tunnel request', async () => {
    const remote = {
      config: { hostname: 'agents.example.com', allow: ['you@example.com'] },
      check: async () => 'you@example.com',
      devices,
    };

    await expect(
      requestAccess({ ...base, headers: { host: 'agents.example.com' }, options: { remote } }),
    ).resolves.toMatchObject({ refusal: null, local: false, login: 'you@example.com' });
  });
});

describe('deviceFor', () => {
  it('finds no device without a source of sessions', () => {
    expect(deviceFor({ source: null, login: null, cookie: undefined, now: 0 })).toBeNull();
  });
});
