import { readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { it } from '#/test-support';
import {
  checkSession,
  closePairing,
  listDevices,
  openPairing,
  pairDevice,
  revokeDevice,
} from './device-access.ts';
import { readDevices } from './device-store.ts';

const now = Date.parse('2026-12-07T10:00:00.000Z');
const MINUTE = 60 * 1000;
const DAY = 24 * 60 * MINUTE;

const filesIn = (tempDir: string) => ({
  devicesFile: join(tempDir, 'devices.json'),
  pairingFile: join(tempDir, 'pairing.json'),
});

const pair = ({
  tempDir,
  name = 'iPhone',
  at = now,
}: {
  tempDir: string;
  name?: string;
  at?: number;
}) => {
  const files = filesIn(tempDir);
  const code = openPairing({ files, now: at });
  return { files, ...pairDevice({ files, code, name, now: at + 1000 }) };
};

describe('pairing a device', () => {
  it('pairs once with the code, storing only the session hash, mode 600', ({ tempDir }) => {
    const files = filesIn(tempDir);
    const code = openPairing({ files, now });

    const paired = pairDevice({ files, code, name: 'iPhone', now });
    const again = pairDevice({ files, code, name: 'Thief', now });

    expect(paired.outcome).toBe('paired');
    expect(paired.token).toMatch(/^[A-Za-z0-9_-]{43}$/);
    expect(again).toEqual({ outcome: 'closed', token: null });
    const text = readFileSync(files.devicesFile, 'utf8');
    expect(text).not.toContain(paired.token);
    expect(text).not.toContain(code);
    expect(statSync(files.devicesFile).mode & 0o777).toBe(0o600);
    expect(readDevices(files.devicesFile).map(({ name }) => name)).toEqual(['iPhone']);
  });

  it('refuses the code after 5 minutes', ({ tempDir }) => {
    const files = filesIn(tempDir);
    const code = openPairing({ files, now });

    expect(pairDevice({ files, code, name: 'iPhone', now: now + 5 * MINUTE })).toEqual({
      outcome: 'closed',
      token: null,
    });
  });

  it('refuses the code once the window is closed', ({ tempDir }) => {
    const files = filesIn(tempDir);
    const code = openPairing({ files, now });
    closePairing(files);

    expect(pairDevice({ files, code, name: 'iPhone', now }).outcome).toBe('closed');
  });

  it('closes the window on the fifth wrong code', ({ tempDir }) => {
    const files = filesIn(tempDir);
    const code = openPairing({ files, now });
    const wrong = code === '000000' ? '111111' : '000000';

    const outcomes = [1, 2, 3, 4, 5].map(
      () => pairDevice({ files, code: wrong, name: 'x', now }).outcome,
    );

    expect(outcomes).toEqual(['wrong', 'wrong', 'wrong', 'wrong', 'closed']);
    expect(pairDevice({ files, code, name: 'iPhone', now }).outcome).toBe('closed');
  });
});

describe('checkSession', () => {
  it('lets the paired device in, and records when it was last seen', ({ tempDir }) => {
    const { files, token } = pair({ tempDir });
    const cookie = `sandwright_session=${token ?? ''}`;

    expect(checkSession({ files, cookie, now: now + 2 * MINUTE })).toMatchObject({
      name: 'iPhone',
    });
    expect(readDevices(files.devicesFile)[0]?.lastSeenAt).toBe('2026-12-07T10:02:00.000Z');
  });

  it('turns away a wrong cookie, an expired session, or a revoked one', ({ tempDir }) => {
    const { files, token } = pair({ tempDir });
    const cookie = `sandwright_session=${token ?? ''}`;

    expect(checkSession({ files, cookie: 'sandwright_session=nope', now })).toBeNull();
    expect(checkSession({ files, cookie, now: now + 31 * DAY })).toBeNull();
    revokeDevice({ files, ref: 'iPhone' });
    expect(checkSession({ files, cookie, now })).toBeNull();
  });
});

describe('listDevices', () => {
  it('lists live devices, and removes expired ones from the file', ({ tempDir }) => {
    const files = filesIn(tempDir);
    pair({ tempDir, name: 'Old phone', at: now - 31 * DAY });
    pair({ tempDir, name: 'iPhone' });

    expect(listDevices({ files, now }).map(({ name }) => name)).toEqual(['iPhone']);
    expect(readDevices(files.devicesFile)).toHaveLength(1);
  });
});

describe('revokeDevice', () => {
  it('removes one device, by name or id', ({ tempDir }) => {
    const { files } = pair({ tempDir, name: 'iPhone' });
    pair({ tempDir, name: 'Pixel' });
    const [, pixel] = readDevices(files.devicesFile);

    expect(revokeDevice({ files, ref: 'iPhone' })).toMatchObject({ device: { name: 'iPhone' } });
    expect(revokeDevice({ files, ref: pixel?.id ?? '' })).toMatchObject({
      device: { name: 'Pixel' },
    });
    expect(readDevices(files.devicesFile)).toEqual([]);
  });

  it('says when no device matches', ({ tempDir }) => {
    expect(revokeDevice({ files: filesIn(tempDir), ref: 'iPad' })).toEqual({
      error: 'No paired device iPad.',
    });
  });
});
