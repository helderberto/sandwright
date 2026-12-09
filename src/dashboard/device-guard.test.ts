import { deviceCsrf, type Device } from '#/devices';
import { guardDeviceWrite, pageCsrf } from './device-guard.ts';
import type { WriteAction } from './route.ts';

const csrfToken = ['csrf', 'f'.repeat(24)].join('-');

const device: Device = {
  id: 'a1b2c3d4',
  name: 'iPhone',
  tokenHash: 'f'.repeat(64),
  pairedAt: '2026-12-07T10:00:00.000Z',
  lastSeenAt: '2026-12-07T10:00:00.000Z',
  expiresAt: '2027-01-06T10:00:00.000Z',
};

const headers = {
  host: 'my-mac.local:4477',
  origin: 'http://my-mac.local:4477',
  'x-sandwright-csrf': deviceCsrf({ secret: csrfToken, deviceId: device.id }),
  'content-type': 'application/json',
};

const FORBIDDEN = { status: 403, error: 'Forbidden' };

const guard = ({
  overrides = {},
  action = 'continue',
  from = device,
}: {
  overrides?: Readonly<Record<string, string | undefined>>;
  action?: WriteAction;
  from?: Device;
}) => guardDeviceWrite({ headers: { ...headers, ...overrides }, csrfToken, device: from, action });

describe('guardDeviceWrite', () => {
  it.each(['continue', 'retry', 'resolve', 'stop'] as const)(
    'lets a paired device %s with its token',
    (action) => {
      expect(guard({ action })).toBeNull();
    },
  );

  it.each(['discard', 'unresolve', 'approve', 'fail', 'stopBatch'] as const)(
    'refuses %s from a device',
    (action) => {
      expect(guard({ action })).toEqual(FORBIDDEN);
    },
  );

  it('refuses a session that came through remote access', () => {
    expect(guard({ from: { ...device, via: 'remote' } })).toEqual(FORBIDDEN);
  });

  it.each([
    { 'x-sandwright-csrf': undefined },
    { 'x-sandwright-csrf': csrfToken },
    { 'x-sandwright-csrf': deviceCsrf({ secret: csrfToken, deviceId: 'e5f6a7b8' }) },
    { origin: undefined },
    { origin: 'http://evil.example' },
    { origin: 'http://localhost:4477' },
  ])('refuses a request without its own origin and token: %o', (overrides) => {
    expect(guard({ overrides })).toEqual(FORBIDDEN);
  });

  it('refuses a body that is not JSON', () => {
    expect(guard({ overrides: { 'content-type': 'text/plain' } })).toEqual({
      status: 415,
      error: 'Unsupported media type',
    });
  });
});

describe('pageCsrf', () => {
  it('gives a LAN device its own token, and remote access or no session none', () => {
    expect(pageCsrf({ device, csrfToken })).toBe(headers['x-sandwright-csrf']);
    expect(pageCsrf({ device: { ...device, via: 'remote' }, csrfToken })).toBeNull();
    expect(pageCsrf({ device: null, csrfToken })).toBeNull();
  });
});
