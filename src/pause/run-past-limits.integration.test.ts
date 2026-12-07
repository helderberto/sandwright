import { join } from 'node:path';
import { PlanLimitError } from '#/shared';
import { it } from '#/test-support';
import { readPause } from './pause-file.ts';
import { runPastLimits } from './run-past-limits.ts';

const NOW = new Date('2026-12-07T15:00:00.000Z');
const tracker = () => ({ paused: vi.fn(async () => {}), resumed: vi.fn(async () => {}) });

describe('runPastLimits', () => {
  it('pauses at the limit, then tries again at the reset time and clears the pause', async ({
    tempDir,
  }) => {
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'Date'], now: NOW });
    const path = join(tempDir, 'claude.json');
    const track = tracker();
    const attempt = vi
      .fn<(resumed: boolean) => Promise<string>>()
      .mockRejectedValueOnce(new PlanLimitError({ resetAt: '2026-12-07T18:00:00.000Z' }))
      .mockResolvedValueOnce('done');

    const run = runPastLimits(
      { gate: { path }, signal: new AbortController().signal, track },
      attempt,
    );
    await vi.waitFor(() => expect(track.paused).toHaveBeenCalledWith('2026-12-07T18:00:00.000Z'));
    await expect(readPause(path)).resolves.toMatchObject({ resetAt: '2026-12-07T18:00:00.000Z' });
    expect(track.resumed).not.toHaveBeenCalled();
    await vi.advanceTimersByTimeAsync(3 * 60 * 60 * 1000);

    await expect(run).resolves.toBe('done');
    expect(attempt.mock.calls).toEqual([[false], [true]]);
    expect(track.resumed).toHaveBeenCalledOnce();
    await expect(readPause(path)).resolves.toBeNull();
  });

  it('passes any other error through, recording no pause', async ({ tempDir }) => {
    const path = join(tempDir, 'claude.json');

    await expect(
      runPastLimits(
        { gate: { path }, signal: new AbortController().signal, track: tracker() },
        () => Promise.reject(new Error('API Error: 529 Overloaded')),
      ),
    ).rejects.toThrow('529');
    await expect(readPause(path)).resolves.toBeNull();
  });
});
