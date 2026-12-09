import type { Job } from '#/shared';
import { runRecord } from '#/test-support';
import { waitForPulls } from './wait-for-pulls.ts';

const held = { reason: 'pull', area: 'dashboard', pull: 1010 } as const;
const input = (hold: Parameters<typeof waitForPulls>[0]['hold']) => ({
  hold,
  job: {} as Job,
  record: runRecord({ status: 'queued' }),
  save: vi.fn(async () => {}),
  signal: new AbortController().signal,
  pollMs: 1,
});

describe('waitForPulls', () => {
  it('records why while held, and goes on once the pull request is gone', async () => {
    const hold = vi
      .fn<() => Promise<typeof held | null>>()
      .mockResolvedValueOnce(held)
      .mockResolvedValueOnce(held)
      .mockResolvedValueOnce(null);
    const options = input(hold);
    await waitForPulls(options);
    expect(hold).toHaveBeenCalledTimes(3);
    expect(options.save).toHaveBeenCalledWith(expect.objectContaining({ waitingFor: held }));
  });

  it('goes on when GitHub cannot be read', async () => {
    const options = input(async () => {
      throw new Error('offline');
    });
    await waitForPulls(options);
    expect(options.save).not.toHaveBeenCalled();
  });

  it('goes on when stopped', async () => {
    const options = { ...input(async () => held), signal: AbortSignal.abort() };
    await waitForPulls(options);
    expect(options.save).not.toHaveBeenCalled();
  });
});
