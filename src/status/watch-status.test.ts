import { watchStatus } from './watch-status.ts';

const tick = () => vi.advanceTimersByTimeAsync(1000);

describe('watchStatus', () => {
  it('draws the table at once, then again only when it changes', async () => {
    vi.useFakeTimers();
    const read = vi
      .fn<() => Promise<readonly string[]>>()
      .mockResolvedValueOnce(['running'])
      .mockResolvedValueOnce(['running'])
      .mockResolvedValue(['done']);
    const draw = vi.fn();
    const controller = new AbortController();

    const watching = watchStatus({ read, draw, pollMs: 1000, signal: controller.signal });
    await vi.advanceTimersByTimeAsync(0);
    expect(draw.mock.calls).toEqual([[['running']]]);

    await tick();
    expect(draw).toHaveBeenCalledTimes(1);

    await tick();
    expect(draw.mock.calls).toEqual([[['running']], [['done']]]);

    controller.abort();
    await watching;
    await tick();
    expect(read).toHaveBeenCalledTimes(3);
  });
});
