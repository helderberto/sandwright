import { readFileSync, statSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { it } from '#/test-support';
import {
  clearPairing,
  readDevices,
  readPairing,
  writeDevices,
  writePairing,
} from './device-store.ts';
import type { Device } from './types.ts';

const device: Device = {
  id: 'a1b2c3d4',
  name: 'iPhone',
  tokenHash: 'f'.repeat(64),
  pairedAt: '2026-12-07T10:00:00.000Z',
  lastSeenAt: '2026-12-07T10:00:00.000Z',
  expiresAt: '2027-01-06T10:00:00.000Z',
};

const window = { codeHash: 'e'.repeat(64), expiresAt: '2026-12-07T10:05:00.000Z', wrongTries: 2 };

const mode = (path: string) => statSync(path).mode & 0o777;

describe('devices file', () => {
  it('writes the devices with mode 600, creating its folder', ({ tempDir }) => {
    const path = join(tempDir, 'state', 'devices.json');

    writeDevices({ path, devices: [device] });

    expect(readDevices(path)).toEqual([device]);
    expect(mode(path)).toBe(0o600);
    expect(JSON.parse(readFileSync(path, 'utf8'))).toEqual({ devices: [device] });
  });

  it('reads no devices from a missing or malformed file', ({ tempDir }) => {
    const path = join(tempDir, 'devices.json');

    expect(readDevices(path)).toEqual([]);
    writeFileSync(path, '{"devices":[{"id":1}]}');
    expect(readDevices(path)).toEqual([]);
    writeFileSync(path, 'nope');
    expect(readDevices(path)).toEqual([]);
  });
});

describe('pairing file', () => {
  it('writes the window with mode 600, then clears it', ({ tempDir }) => {
    const path = join(tempDir, 'pairing.json');

    writePairing({ path, window });

    expect(readPairing(path)).toEqual(window);
    expect(mode(path)).toBe(0o600);
    clearPairing(path);
    expect(readPairing(path)).toBeNull();
    clearPairing(path);
  });

  it('reads no window from a malformed file', ({ tempDir }) => {
    const path = join(tempDir, 'pairing.json');
    writeFileSync(path, '{"codeHash":1}');

    expect(readPairing(path)).toBeNull();
  });
});
