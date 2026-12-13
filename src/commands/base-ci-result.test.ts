import type { BaseChecks } from '#/issues';
import { baseCiResult } from './base-ci-result.ts';

const answering = (...answers: readonly BaseChecks[]) => {
  const ci = vi.fn<(sha: string) => Promise<BaseChecks>>();
  answers.forEach((answer) => ci.mockResolvedValueOnce(answer));
  return ci;
};

describe('baseCiResult', () => {
  it('returns a settled result at once', async () => {
    const ci = answering({ state: 'green' });

    await expect(
      baseCiResult({ ci, sha: 'abc', signal: new AbortController().signal, pollMs: 0 }),
    ).resolves.toEqual({ state: 'green' });
    expect(ci).toHaveBeenCalledOnce();
  });

  it('polls while pending and returns the settled result', async () => {
    const ci = answering(
      { state: 'pending' },
      { state: 'pending' },
      { state: 'red', failing: ['t'], url: 'u' },
    );

    await expect(
      baseCiResult({ ci, sha: 'abc', signal: new AbortController().signal, pollMs: 0 }),
    ).resolves.toEqual({ state: 'red', failing: ['t'], url: 'u' });
    expect(ci).toHaveBeenCalledTimes(3);
  });

  it('stops waiting when the run stops, and reports it aborted', async () => {
    const controller = new AbortController();
    const ci = vi.fn(async () => {
      controller.abort(new Error('Stopped'));
      return { state: 'pending' } as const;
    });

    await expect(
      baseCiResult({ ci, sha: 'abc', signal: controller.signal, pollMs: 60_000 }),
    ).resolves.toEqual({ state: 'aborted' });
    expect(ci).toHaveBeenCalledOnce();
  });
});
