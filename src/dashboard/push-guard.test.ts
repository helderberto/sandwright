import { deviceCsrf, type Device } from '#/devices';
import { guardPush } from './push-guard.ts';

const device: Device = {
  id: 'abcd1234',
  name: 'phone',
  tokenHash: 'h',
  pairedAt: 't',
  lastSeenAt: 't',
  expiresAt: 't',
};
const remote: Device = { ...device, via: 'remote', login: 'me@example.com' };
const SECRET = 'page-secret';
const JSON_TYPE = { 'content-type': 'application/json' };

const guard = (headers: Record<string, string>, who: Device | null) =>
  guardPush({ headers, port: 4477, csrfToken: SECRET, device: who });

describe('guardPush', () => {
  it('lets a LAN device subscribe from its own page, with its own token', () => {
    const headers = {
      ...JSON_TYPE,
      host: 'my-mac.local:4477',
      origin: 'http://my-mac.local:4477',
      'x-sandwright-csrf': deviceCsrf({ secret: SECRET, deviceId: device.id }),
    };

    expect(guard(headers, device)).toBeNull();
    expect(guard({ ...headers, 'x-sandwright-csrf': 'other' }, device)).toEqual({
      status: 403,
      error: 'Forbidden',
    });
  });

  it('lets a device behind a tunnel subscribe, from the tunnel origin only', () => {
    const headers = { ...JSON_TYPE, host: 'dash.example.com', origin: 'https://dash.example.com' };

    expect(guard(headers, remote)).toBeNull();
    expect(guard({ ...headers, origin: 'https://evil.example' }, remote)?.status).toBe(403);
    expect(guard({ ...headers, origin: 'http://dash.example.com' }, remote)?.status).toBe(403);
  });

  it('wants JSON, so another site cannot post a form', () => {
    const headers = { host: 'dash.example.com', origin: 'https://dash.example.com' };

    expect(guard({ ...headers, 'content-type': 'text/plain' }, remote)?.status).toBe(415);
  });

  it('holds this machine to the usual write guard', () => {
    expect(
      guard({ ...JSON_TYPE, host: 'localhost:4477', origin: 'http://localhost:4477' }, null)
        ?.status,
    ).toBe(403);
  });
});
