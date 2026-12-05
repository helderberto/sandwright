import { withTimeout } from './with-timeout.ts';

const fallback = (reason: string) => `fallback: ${reason}`;

describe('withTimeout', () => {
  it("settles with the task's value", async () => {
    await expect(
      withTimeout({ task: async () => 'done', timeoutMs: 1000, fallback }),
    ).resolves.toBe('done');
  });

  it('settles with the fallback when the task throws', async () => {
    await expect(
      withTimeout({
        task: () => Promise.reject(new Error('boom')),
        timeoutMs: 1000,
        fallback,
      }),
    ).resolves.toBe('fallback: boom');
  });

  it('settles with the fallback when the task hangs', async () => {
    vi.useFakeTimers();
    const result = withTimeout({
      task: () => new Promise<string>(() => {}),
      timeoutMs: 15_000,
      fallback,
    });

    await vi.advanceTimersByTimeAsync(15_000);

    await expect(result).resolves.toBe('fallback: no answer within 15s');
  });
});
