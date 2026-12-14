import { nextEvent } from './next-event.ts';
import type { Running } from './types.ts';

const finished: Running<string> = {
  task: { kind: 'lesson' },
  settled: Promise.resolve({ task: { kind: 'lesson' }, startedAt: 1, result: 'done' }),
};

describe('nextEvent', () => {
  it('returns null when the wait ends first', async () => {
    const sleep = vi.fn(async () => undefined);

    expect(
      await nextEvent({ ms: 5, running: [], signal: new AbortController().signal, sleep }),
    ).toBe(null);
  });

  it('returns a run that finishes during the wait, and stops the timer', async () => {
    const sleep = vi.fn(
      ({ signal }: { signal: AbortSignal }) =>
        new Promise<void>((resolve) => signal.addEventListener('abort', () => resolve())),
    );

    const event = await nextEvent({
      ms: 5,
      running: [finished],
      signal: new AbortController().signal,
      sleep,
    });

    expect(event).toMatchObject({ result: 'done' });
    expect(sleep.mock.calls[0]?.[0].signal.aborted).toBe(true);
  });
});
