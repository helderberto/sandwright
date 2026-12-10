import { gateRemote, type RemoteAccess } from './remote-gate.ts';

const HOST = 'agents.example.com';

const remote = (login: string | null): RemoteAccess => ({
  config: { hostname: HOST, allow: ['you@example.com'] },
  check: async () => login,
  devices: { devicesFile: '/x/devices.json', pairingFile: '/x/pairing.json' },
});

const gate = ({
  login = 'you@example.com',
  headers = { host: HOST },
  method = 'GET',
  remoteAddress = '127.0.0.1',
}: {
  login?: string | null;
  headers?: Record<string, string>;
  method?: string;
  remoteAddress?: string;
} = {}) => gateRemote({ headers, method, remoteAddress, port: 4477, remote: remote(login) });

describe('gateRemote', () => {
  it('lets in a verified identity on the list', async () => {
    await expect(gate()).resolves.toEqual({ kind: 'remote', login: 'you@example.com' });
  });

  it('answers 401 with no verified identity', async () => {
    await expect(gate({ login: null })).resolves.toEqual({
      kind: 'refused',
      status: 401,
      reason: 'no identity',
    });
  });

  it('answers 403 to an identity off the list', async () => {
    await expect(gate({ login: 'friend@example.com' })).resolves.toEqual({
      kind: 'refused',
      status: 403,
      reason: 'identity off the list',
      login: 'friend@example.com',
    });
  });

  it('refuses a Host that is not the tunnel name, even with a good identity', async () => {
    await expect(gate({ headers: { host: 'evil.example.net' } })).resolves.toEqual({
      kind: 'refused',
      status: 403,
      reason: 'wrong host',
    });
    await expect(gate({ headers: {} })).resolves.toEqual({
      kind: 'refused',
      status: 403,
      reason: 'wrong host',
    });
  });

  it('treats a plain localhost request on loopback as this machine', async () => {
    await expect(gate({ login: null, headers: { host: 'localhost:4477' } })).resolves.toEqual({
      kind: 'local',
    });
  });

  it.each([
    ['cf-ray', { 'cf-ray': 'abc' }],
    ['x-forwarded-for', { 'x-forwarded-for': '203.0.113.9' }],
    ['tailscale-user-login', { 'tailscale-user-login': 'you@example.com' }],
    ['cf-connecting-ip', { 'cf-connecting-ip': '203.0.113.9' }],
  ])('never takes a request with %s for this machine, whatever its Host', async (_, extra) => {
    await expect(
      gate({ login: null, headers: { host: 'localhost:4477', ...extra } }),
    ).resolves.toEqual({ kind: 'refused', status: 403, reason: 'wrong host' });
  });

  it('refuses a localhost request from another address', async () => {
    await expect(
      gate({ login: null, headers: { host: 'localhost:4477' }, remoteAddress: '192.168.1.5' }),
    ).resolves.toEqual({ kind: 'refused', status: 403, reason: 'wrong host' });
  });

  it('reads the allow list afresh, so a removed identity is refused at once', async () => {
    const readAllow = async () => ['other@example.com'];

    await expect(
      gateRemote({
        headers: { host: HOST },
        method: 'GET',
        remoteAddress: '127.0.0.1',
        port: 4477,
        remote: { ...remote('you@example.com'), readAllow },
      }),
    ).resolves.toMatchObject({ kind: 'refused', status: 403, reason: 'identity off the list' });
  });

  it('refuses a write whose Origin is not the tunnel name', async () => {
    await expect(gate({ method: 'POST', headers: { host: HOST } })).resolves.toEqual({
      kind: 'refused',
      status: 403,
      reason: 'wrong origin',
    });
    await expect(
      gate({ method: 'POST', headers: { host: HOST, origin: 'https://evil.example.net' } }),
    ).resolves.toEqual({ kind: 'refused', status: 403, reason: 'wrong origin' });
    await expect(
      gate({ method: 'POST', headers: { host: HOST, origin: `https://${HOST}` } }),
    ).resolves.toMatchObject({ kind: 'remote' });
  });
});
