import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { it } from './temp-dir.ts';
import { BEAT_INTERVAL_MS, startHeartbeat } from './vm-heartbeat.ts';

describe('startHeartbeat', () => {
  it('writes the file at once, rewrites it each interval and removes it on stop', async ({
    tempDir,
  }) => {
    vi.useFakeTimers();
    const path = join(tempDir, 'beat');
    const beat = startHeartbeat(path);
    expect(readFileSync(path, 'utf8')).toBe('1');
    vi.advanceTimersByTime(BEAT_INTERVAL_MS * 2);
    expect(readFileSync(path, 'utf8')).toBe('3');
    beat.stop();
    expect(existsSync(path)).toBe(false);
    vi.advanceTimersByTime(BEAT_INTERVAL_MS * 2);
    expect(existsSync(path)).toBe(false);
  });
});
