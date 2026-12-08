import { deviceViews, formatDevices } from './format-devices.ts';
import type { Device } from './types.ts';

const device = (overrides: Partial<Device>): Device => ({
  id: 'a1b2c3d4',
  name: 'iPhone',
  tokenHash: 'f'.repeat(64),
  pairedAt: '2026-12-01T10:00:00.000Z',
  lastSeenAt: '2026-12-07T09:58:00.000Z',
  expiresAt: '2026-12-31T10:00:00.000Z',
  ...overrides,
});

describe('deviceViews', () => {
  it('keeps names and dates, never the hash', () => {
    expect(deviceViews([device({})])).toEqual([
      {
        id: 'a1b2c3d4',
        name: 'iPhone',
        pairedAt: '2026-12-01T10:00:00.000Z',
        lastSeenAt: '2026-12-07T09:58:00.000Z',
      },
    ]);
  });
});

describe('formatDevices', () => {
  it('lists each device with its id and dates', () => {
    expect(
      formatDevices([device({}), device({ id: 'e5f6a7b8', name: 'Pixel 9' })]).split('\n'),
    ).toEqual([
      'NAME     ID        PAIRED            LAST SEEN',
      'iPhone   a1b2c3d4  2026-12-01 10:00  2026-12-07 09:58',
      'Pixel 9  e5f6a7b8  2026-12-01 10:00  2026-12-07 09:58',
    ]);
  });

  it('says how to pair when there are none', () => {
    expect(formatDevices([])).toBe('No paired devices. Pair one with: sandwright dashboard pair');
  });
});
