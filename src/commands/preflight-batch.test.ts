import type { Job } from '#/shared';
import { withSlot } from '#/slots';
import type { PreflightResult } from './preflight.ts';
import { budgetClock, preflightBatch } from './preflight-batch.ts';

const preflight = vi.fn();

vi.mock('#/runners', () => ({ createJobPreflight: () => preflight }));
vi.mock('#/slots', async (original) => ({
  ...(await original<typeof import('#/slots')>()),
  withSlot: vi.fn(),
}));

const job = {
  name: 'a',
  branch: 'sandwright/a-1',
  logPath: '/logs/a-1.log',
  repo: '/w/a',
  checks: ['npm test'],
} as unknown as Job;

const setup = () => {
  const git = vi.fn(async (args: readonly string[]) => (args[0] === 'rev-parse' ? 'abc123\n' : ''));
  const share = vi.fn(({ run }: { run: () => Promise<PreflightResult> }) => run());
  const { signal } = new AbortController();
  const run = { secrets: {}, git, signal, slots: { dir: '/slots', max: null }, share };
  return { git, share, signal, run };
};

describe('preflightBatch', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.mocked(withSlot).mockImplementation(async (_options, work) => work(3));
  });

  it('deletes the preflight branch after checking, and fails the batch on a failed check', async () => {
    preflight.mockResolvedValueOnce({ command: 'npm test', output: 'boom' });
    const { git, signal, run } = setup();

    const passed = await preflightBatch({
      batch: { jobs: [job], stamp: '1', skip: false },
      run,
    });

    expect(passed).toMatchObject({ passed: false });
    expect(preflight).toHaveBeenCalledWith(
      expect.objectContaining({ branch: 'sandwright/preflight-1' }),
      signal,
    );
    expect(git).toHaveBeenCalledWith(['branch', '-D', 'sandwright/preflight-1']);
  });

  it('runs the checks in a check slot, with the slot in the job env', async () => {
    preflight.mockResolvedValueOnce(null);
    const { run } = setup();

    await preflightBatch({ batch: { jobs: [job], stamp: '1', skip: false }, run });

    expect(withSlot).toHaveBeenCalledWith(
      expect.objectContaining({ slots: { dir: '/slots', max: null } }),
      expect.any(Function),
    );
    expect(preflight.mock.calls.at(-1)?.[0].env).toMatchObject({ SANDWRIGHT_SLOT: '3' });
  });

  it('shares the result by repo, base sha and checks', async () => {
    preflight.mockResolvedValueOnce(null);
    const { share, run } = setup();

    await preflightBatch({ batch: { jobs: [job], stamp: '1', skip: false }, run });

    expect(share).toHaveBeenCalledWith(
      expect.objectContaining({ key: { repo: '/w/a', sha: 'abc123', checks: ['npm test'] } }),
    );
  });

  it('shares nothing when the batch skips the preflight', async () => {
    const { share, run } = setup();

    await preflightBatch({ batch: { jobs: [job], stamp: '1', skip: true }, run });

    expect(share).not.toHaveBeenCalled();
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
