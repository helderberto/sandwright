import { join } from 'node:path';
import { it } from '#/test-support';
import { readDeviceActions, recordDeviceAction } from './device-actions.ts';

const files = (tempDir: string) => ({
  devicesFile: join(tempDir, 'state', 'devices.json'),
  pairingFile: join(tempDir, 'state', 'pairing.json'),
});

const entry = {
  runId: 'sandwright-a',
  action: 'continue',
  device: 'iPhone',
  at: '2026-12-08T10:00:00.000Z',
} as const;

describe('device actions', () => {
  it('reads nothing before the first action', ({ tempDir }) => {
    expect(readDeviceActions(files(tempDir))).toStrictEqual([]);
  });

  it('keeps each action a device took, oldest first', ({ tempDir }) => {
    recordDeviceAction({ files: files(tempDir), entry });
    recordDeviceAction({ files: files(tempDir), entry: { ...entry, action: 'resolve' } });

    expect(readDeviceActions(files(tempDir))).toStrictEqual([
      entry,
      { ...entry, action: 'resolve' },
    ]);
  });

  it('keeps the latest 500', ({ tempDir }) => {
    Array.from({ length: 501 }, (_, index) =>
      recordDeviceAction({
        files: files(tempDir),
        entry: { ...entry, runId: `sandwright-${index}` },
      }),
    );

    const kept = readDeviceActions(files(tempDir));

    expect(kept).toHaveLength(500);
    expect(kept[0]?.runId).toBe('sandwright-1');
  });
});
