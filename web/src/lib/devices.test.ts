import {
  defaultDeviceName,
  fetchDevices,
  openPairing,
  pairCodeFromUrl,
  typedCode,
  pairThisDevice,
  revokeDevice,
} from './devices';

const reply = (status: number, body: unknown) =>
  vi.fn().mockResolvedValue(new Response(JSON.stringify(body), { status }));

describe('pairThisDevice', () => {
  it.each([
    [200, { ok: true }, 'paired'],
    [401, { error: 'Wrong code' }, 'wrong'],
    [410, { error: 'No pairing window is open' }, 'closed'],
    [500, { error: 'Internal error' }, 'offline'],
  ] as const)('reads %i as %s', async (status, body, outcome) => {
    const fetch = reply(status, body);
    vi.stubGlobal('fetch', fetch);

    expect(await pairThisDevice({ code: '482-913', name: 'iPhone' })).toBe(outcome);
    expect(fetch).toHaveBeenCalledWith('/api/pair', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: '{"code":"482-913","name":"iPhone"}',
    });
  });

  it('reads no answer as offline', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new TypeError('Failed to fetch')));

    expect(await pairThisDevice({ code: '1', name: 'x' })).toBe('offline');
  });
});

describe('fetchDevices', () => {
  it('reads the devices, and whether the dashboard runs with --lan', async () => {
    const devices = [{ id: 'a1b2c3d4', name: 'iPhone', pairedAt: 'x', lastSeenAt: 'y' }];
    vi.stubGlobal('fetch', reply(200, { lan: true, devices }));

    expect(await fetchDevices(new AbortController().signal)).toEqual({ lan: true, devices });
  });
});

describe('openPairing', () => {
  it('opens a window with the write token', async () => {
    const window = { code: '482-913', links: ['http://m.local:4477/?pair=482913'], qr: '<svg/>' };
    const fetch = reply(200, { ...window, expiresAt: '2026-12-07T10:05:00.000Z' });
    vi.stubGlobal('fetch', fetch);

    expect(await openPairing('tok')).toMatchObject(window);
    expect(fetch).toHaveBeenCalledWith('/api/pairing', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-sandwright-csrf': 'tok' },
      body: '{}',
    });
  });

  it('says why the dashboard refused', async () => {
    vi.stubGlobal('fetch', reply(409, { error: 'Start the dashboard with --lan.' }));

    expect(await openPairing('tok')).toEqual({ error: 'Start the dashboard with --lan.' });
  });
});

describe('revokeDevice', () => {
  it('revokes a device by id, with the write token', async () => {
    const fetch = reply(200, { ok: true, name: 'iPhone' });
    vi.stubGlobal('fetch', fetch);

    expect(await revokeDevice({ id: 'a1b2c3d4', token: 'tok' })).toBe(true);
    expect(fetch).toHaveBeenCalledWith('/api/devices/a1b2c3d4/revoke', expect.anything());
  });
});

describe('defaultDeviceName', () => {
  it.each([
    ['Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) Safari/604.1', 'iPhone'],
    ['Mozilla/5.0 (iPad; CPU OS 18_0 like Mac OS X)', 'iPad'],
    ['Mozilla/5.0 (Linux; Android 15; Pixel 9) Chrome/131.0', 'Android phone'],
    ['Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)', 'Mac'],
    ['Mozilla/5.0 (Windows NT 10.0; Win64; x64)', 'Windows PC'],
    ['curl/8.0', 'This device'],
  ])('names %s as %s', (userAgent, name) => {
    expect(defaultDeviceName(userAgent)).toBe(name);
  });
});

describe('pairCodeFromUrl', () => {
  it('reads the code a QR code carries', () => {
    expect(pairCodeFromUrl('?pair=482913')).toBe('482-913');
    expect(pairCodeFromUrl('?pair=48')).toBe('');
    expect(pairCodeFromUrl('')).toBe('');
  });
});

describe('typedCode', () => {
  it.each([
    ['7', '7'],
    ['718', '718'],
    ['7188', '718-8'],
    ['718857', '718-857'],
    ['718-857', '718-857'],
    ['718 857 9', '718-857'],
    ['abc', ''],
  ])('shows %s as %s', (input, shown) => {
    expect(typedCode(input)).toBe(shown);
  });
});
