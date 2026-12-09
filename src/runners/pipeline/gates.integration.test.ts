import { join } from 'node:path';
import { it } from '#/test-support';
import { checkTurn, loadTurn } from './gates.ts';

const signal = new AbortController().signal;

const gatesIn = ({ tempDir, maxChecks = 1, read = () => 0 }: GatesInput) => ({
  checkSlots: { dir: join(tempDir, 'slots'), max: maxChecks, intervalMs: 5 },
  load: { maxLoad: 8, read, intervalMs: 5 },
});

interface GatesInput {
  readonly tempDir: string;
  readonly maxChecks?: number;
  readonly read?: () => number;
}

describe('checkTurn', () => {
  it('makes a second run wait for the first run to finish its checks', async ({ tempDir }) => {
    const gates = gatesIn({ tempDir });
    const event = vi.fn();
    const trackWait = vi.fn(async () => {});
    const firstMayEnd = Promise.withResolvers<undefined>();
    const firstStarted = Promise.withResolvers<undefined>();
    const first = checkTurn({ gates, holder: 'a', signal, trackWait })(async () => {
      event('a start');
      firstStarted.resolve(undefined);
      await firstMayEnd.promise;
      event('a end');
    });
    await firstStarted.promise;
    const second = checkTurn({ gates, holder: 'b', signal, trackWait })(async () => {
      event('b start');
    });
    await vi.waitFor(() => expect(trackWait).toHaveBeenCalledWith('Waiting for a check slot'));
    firstMayEnd.resolve(undefined);
    await Promise.all([first, second]);
    expect(event.mock.calls.flat()).toEqual(['a start', 'a end', 'b start']);
  });

  it('holds the checks while the load is above the cap, and releases them when it drops', async ({
    tempDir,
  }) => {
    const read = vi.fn<() => number>().mockReturnValueOnce(20).mockReturnValue(1);
    const trackWait = vi.fn(async () => {});
    const work = vi.fn(async () => 'ran');
    const result = await checkTurn({
      gates: gatesIn({ tempDir, read }),
      holder: 'a',
      signal,
      trackWait,
    })(work);
    expect(result).toBe('ran');
    expect(trackWait).toHaveBeenCalledWith('Waiting for the load to drop: 20.0, above 8');
    expect(read).toHaveBeenCalledTimes(2);
  });
});

describe('loadTurn', () => {
  it('holds the start of an agent while the load is above the cap', async ({ tempDir }) => {
    const read = vi.fn<() => number>().mockReturnValueOnce(20).mockReturnValue(1);
    const trackWait = vi.fn(async () => {});
    await loadTurn({ gates: gatesIn({ tempDir, read }), signal, trackWait });
    expect(trackWait).toHaveBeenCalledOnce();
    expect(read).toHaveBeenCalledTimes(2);
  });
});
