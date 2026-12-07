import { readdir, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { it } from '#/test-support';
import { claimProbe, clearPause, readPause, readPauses, recordPause } from './pause-file.ts';

const now = new Date('2026-12-07T15:00:00.000Z');

describe('recordPause', () => {
  it('records the reset time the agent gave', async ({ tempDir }) => {
    const path = join(tempDir, 'pauses', 'claude.json');

    await recordPause({ path, resetAt: '2026-12-07T18:00:00.000Z', now });

    await expect(readPause(path)).resolves.toEqual({
      since: '2026-12-07T15:00:00.000Z',
      resetAt: '2026-12-07T18:00:00.000Z',
      until: '2026-12-07T18:00:00.000Z',
    });
  });

  it('tries again in 15 minutes without a reset time', async ({ tempDir }) => {
    const path = join(tempDir, 'claude.json');

    await recordPause({ path, resetAt: null, now });

    await expect(readPause(path)).resolves.toMatchObject({
      resetAt: null,
      until: '2026-12-07T15:15:00.000Z',
    });
  });
});

describe('readPause', () => {
  it('reads no pause from a missing or malformed file', async ({ tempDir }) => {
    const path = join(tempDir, 'claude.json');
    await expect(readPause(path)).resolves.toBeNull();
    await writeFile(path, '{"since": 1}');
    await expect(readPause(path)).resolves.toBeNull();
  });
});

describe('claimProbe', () => {
  it('lets one caller probe each window, and moves the window on', async ({ tempDir }) => {
    const path = join(tempDir, 'claude.json');
    const pause = await recordPause({ path, resetAt: null, now });
    const later = new Date('2026-12-07T15:16:00.000Z');

    const claims = await Promise.all([
      claimProbe({ path, pause, now: later }),
      claimProbe({ path, pause, now: later }),
    ]);

    expect(claims.toSorted()).toEqual([false, true]);
    await expect(readPause(path)).resolves.toEqual({
      since: '2026-12-07T15:00:00.000Z',
      resetAt: null,
      until: '2026-12-07T15:31:00.000Z',
    });
  });
});

describe('clearPause', () => {
  it('clears a pause recorded before the run that got through started', async ({ tempDir }) => {
    const path = join(tempDir, 'claude.json');
    const pause = await recordPause({ path, resetAt: null, now });
    await claimProbe({ path, pause, now: new Date('2026-12-07T15:16:00.000Z') });

    await clearPause({ path, startedAt: new Date('2026-12-07T15:16:00.000Z') });

    await expect(readdir(tempDir)).resolves.toEqual([]);
  });

  it('keeps a pause recorded after the run started', async ({ tempDir }) => {
    const path = join(tempDir, 'claude.json');
    await recordPause({ path, resetAt: null, now });

    await clearPause({ path, startedAt: new Date('2026-12-07T14:00:00.000Z') });

    await expect(readPause(path)).resolves.not.toBeNull();
  });

  it('does nothing without a pause', async ({ tempDir }) => {
    await expect(
      clearPause({ path: join(tempDir, 'claude.json'), startedAt: now }),
    ).resolves.toBeUndefined();
  });
});

describe('readPauses', () => {
  it('reads every pause in the folder, skipping other files', async ({ tempDir }) => {
    await recordPause({ path: join(tempDir, 'claude-a.json'), resetAt: null, now });
    await writeFile(join(tempDir, 'claude-a.json.probe-1'), '');

    await expect(readPauses(tempDir)).resolves.toEqual([
      expect.objectContaining({ since: '2026-12-07T15:00:00.000Z' }),
    ]);
  });

  it('is empty without the folder', async ({ tempDir }) => {
    await expect(readPauses(join(tempDir, 'none'))).resolves.toEqual([]);
  });
});
