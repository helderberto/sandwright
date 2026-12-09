import {
  deviceName,
  findDevice,
  findSession,
  liveDevices,
  newDevice,
  sessionCookie,
  sessionToken,
  touchDevice,
} from './device-sessions.ts';
import type { Device } from './types.ts';

const now = Date.parse('2026-12-07T10:00:00.000Z');
const DAY = 24 * 60 * 60 * 1000;

const device = (overrides: Partial<Device>): Device => ({
  id: 'a1b2c3d4',
  name: 'iPhone',
  tokenHash: 'f'.repeat(64),
  pairedAt: '2026-12-01T10:00:00.000Z',
  lastSeenAt: '2026-12-01T10:00:00.000Z',
  expiresAt: '2026-12-31T10:00:00.000Z',
  ...overrides,
});

describe('newDevice', () => {
  it('makes a random token, and keeps only its hash, for 30 days', () => {
    const { device: made, token } = newDevice({ name: 'iPhone', now });

    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(JSON.stringify(made)).not.toContain(token);
    expect(made).toMatchObject({
      id: expect.stringMatching(/^[0-9a-f]{8}$/),
      name: 'iPhone',
      pairedAt: '2026-12-07T10:00:00.000Z',
      lastSeenAt: '2026-12-07T10:00:00.000Z',
      expiresAt: '2027-01-06T10:00:00.000Z',
    });
    expect(newDevice({ name: 'iPhone', now }).token).not.toBe(token);
  });
});

describe('deviceName', () => {
  it('trims the name, and caps its length', () => {
    expect(deviceName('  Pixel 9  ')).toBe('Pixel 9');
    expect(deviceName('x'.repeat(100))).toHaveLength(60);
  });

  it('names a device with no name', () => {
    expect(deviceName('   ')).toBe('Device');
  });
});

describe('newDevice for a remote identity', () => {
  it('marks the session remote and ties it to the identity', () => {
    const { device: made } = newDevice({ name: 'Laptop', now, login: 'you@example.com' });

    expect(made).toMatchObject({ via: 'remote', login: 'you@example.com' });
    expect(newDevice({ name: 'Phone', now }).device).not.toHaveProperty('via');
  });
});

describe('sessionCookie over a tunnel', () => {
  it('adds Secure only when asked', () => {
    expect(sessionCookie('tok', { secure: true })).toMatch(/; Secure$/);
    expect(sessionCookie('tok')).not.toContain('Secure');
  });
});

describe('sessionCookie', () => {
  it('is HttpOnly, SameSite=Strict, for the whole site, for 30 days', () => {
    expect(sessionCookie('tok')).toBe(
      `sandwright_session=tok; HttpOnly; SameSite=Strict; Path=/; Max-Age=${30 * 24 * 60 * 60}`,
    );
  });
});

describe('sessionToken', () => {
  it('reads the session from the Cookie header', () => {
    expect(sessionToken('theme=dark; sandwright_session=tok')).toBe('tok');
    expect(sessionToken('sandwright_token=tok')).toBe('');
    expect(sessionToken(undefined)).toBe('');
  });
});

describe('findSession', () => {
  const { device: paired, token } = newDevice({ name: 'iPhone', now });

  it('finds the device whose token it is', () => {
    expect(findSession({ devices: [device({}), paired], token, now })).toEqual(paired);
  });

  it('finds nothing for a wrong or empty token', () => {
    expect(findSession({ devices: [paired], token: 'nope', now })).toBeNull();
    expect(findSession({ devices: [paired], token: '', now })).toBeNull();
  });

  it('finds nothing once the session expired', () => {
    expect(findSession({ devices: [paired], token, now: now + 30 * DAY })).toBeNull();
  });
});

describe('liveDevices', () => {
  it('drops expired devices', () => {
    const gone = device({ id: 'gone', expiresAt: '2026-12-07T09:59:59.000Z' });

    expect(liveDevices({ devices: [gone, device({})], now })).toEqual([device({})]);
  });
});

describe('touchDevice', () => {
  it('records when the device was last seen', () => {
    expect(touchDevice({ devices: [device({})], id: 'a1b2c3d4', now })).toEqual([
      device({ lastSeenAt: '2026-12-07T10:00:00.000Z' }),
    ]);
  });

  it('leaves the devices as they are within a minute of the last visit', () => {
    const seen = device({ lastSeenAt: '2026-12-07T09:59:30.000Z' });

    expect(touchDevice({ devices: [seen], id: 'a1b2c3d4', now })).toBeNull();
  });
});

describe('findDevice', () => {
  const devices = [
    device({ id: 'aaaa1111', name: 'iPhone' }),
    device({ id: 'bbbb2222', name: 'Pixel' }),
    device({ id: 'cccc3333', name: 'Pixel' }),
  ];

  it('finds a device by id or by name', () => {
    expect(findDevice({ devices, ref: 'aaaa1111' })).toEqual({ device: devices[0] });
    expect(findDevice({ devices, ref: 'iphone' })).toEqual({ device: devices[0] });
  });

  it('says when none matches, or more than one', () => {
    expect(findDevice({ devices, ref: 'iPad' })).toEqual({ error: 'No paired device iPad.' });
    expect(findDevice({ devices, ref: 'Pixel' })).toEqual({
      error: 'More than one device is named Pixel: use its id, bbbb2222 or cccc3333.',
    });
  });
});
