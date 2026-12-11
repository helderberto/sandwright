import type { Job } from '#/shared';
import { budgetClock, preflightBatch } from './preflight-batch.ts';

const preflight = vi.fn();

vi.mock('#/runners', () => ({ createJobPreflight: () => preflight }));

const job = { name: 'a', branch: 'sandwright/a-1', logPath: '/logs/a-1.log', repo: '/w/a' } as Job;

describe('preflightBatch', () => {
  it('deletes the preflight branch after checking, and fails the batch on a failed check', async () => {
    preflight.mockResolvedValueOnce({ command: 'npm test', output: 'boom' });
    vi.spyOn(console, 'log').mockImplementation(() => {});
    const git = vi.fn(async () => '');
    const { signal } = new AbortController();

    const passed = await preflightBatch({
      batch: { jobs: [job], stamp: '1', skip: false },
      run: { secrets: {}, git, signal },
    });

    expect(passed).toMatchObject({ passed: false });
    expect(preflight).toHaveBeenCalledWith(
      expect.objectContaining({ branch: 'sandwright/preflight-1' }),
      signal,
    );
    expect(git).toHaveBeenCalledWith(['branch', '-D', 'sandwright/preflight-1']);
  });
});

describe('budgetClock', () => {
  it('is the given signal without a budget', () => {
    const { signal } = new AbortController();

    expect(budgetClock({ signal, budgetMs: null })).toEqual({ signal, runs: { signal } });
  });

  it('aborts when the given signal does, under a budget', () => {
    const controller = new AbortController();
    const { signal } = budgetClock({ signal: controller.signal, budgetMs: 60_000 });

    controller.abort(new Error('Stopped'));

    expect(signal.aborted).toBe(true);
  });

  it('gives runs the given signal and a budget apart, sharing one clock', async () => {
    const given = new AbortController().signal;
    const { signal, runs } = budgetClock({ signal: given, budgetMs: 1 });

    await new Promise((resolve) => signal.addEventListener('abort', resolve, { once: true }));

    expect(runs.signal).toBe(given);
    expect(runs.budget?.aborted).toBe(true);
  });
});
