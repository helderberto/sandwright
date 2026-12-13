import type { BaseChecks } from '#/issues';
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

const setup = (...answers: readonly BaseChecks[]) => {
  const ci = vi.fn<(sha: string) => Promise<BaseChecks>>(async () => ({ state: 'none' }));
  answers.forEach((answer) => ci.mockResolvedValueOnce(answer));
  const git = vi.fn(async (args: readonly string[]) => (args[0] === 'rev-parse' ? 'abc123\n' : ''));
  const share = vi.fn(({ run }: { run: () => Promise<PreflightResult> }) => run());
  const { signal } = new AbortController();
  const run = {
    secrets: {},
    git,
    signal,
    slots: { dir: '/slots', max: null },
    share,
    ci,
    pollMs: 0,
  };
  return { git, share, signal, run, ci };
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

describe('preflightBatch with CI', () => {
  beforeEach(() => {
    vi.spyOn(console, 'log').mockImplementation(() => {});
    vi.mocked(withSlot).mockImplementation(async (_options, work) => work(3));
  });

  const batch = { jobs: [job], stamp: '1', skip: false };

  it('starts the runs on a green head commit, without running the checks', async () => {
    const { run, ci } = setup({ state: 'green' });

    await expect(preflightBatch({ batch, run })).resolves.toEqual({ passed: true });
    expect(ci).toHaveBeenCalledWith('abc123');
    expect(preflight).not.toHaveBeenCalled();
  });

  it('refuses on a red head commit, naming the failing check', async () => {
    const url = 'https://github.com/me/app/commit/abc123/checks';
    const { run } = setup({ state: 'red', failing: ['test', 'lint'], url });

    const result = await preflightBatch({ batch, run });

    expect(result).toEqual({
      passed: false,
      failure: {
        command: 'test',
        output: expect.stringContaining('CI check test failed on abc123'),
      },
      logPath: url,
    });
    expect(preflight).not.toHaveBeenCalled();
    expect(console.log).toHaveBeenCalledWith(
      expect.stringMatching(/`test`.*--skip-preflight.*preflight\.ignoreChecks/s),
    );
  });

  it('waits while the head commit is pending, then follows its result', async () => {
    const { run, ci } = setup({ state: 'pending' }, { state: 'pending' }, { state: 'green' });

    await expect(preflightBatch({ batch, run })).resolves.toEqual({ passed: true });
    expect(ci).toHaveBeenCalledTimes(3);
    expect(preflight).not.toHaveBeenCalled();
  });

  it('ends aborted, without running the checks, when stopped while CI is pending', async () => {
    const controller = new AbortController();
    const { run, ci } = setup();
    ci.mockImplementation(async () => {
      controller.abort(new Error('Stopped'));
      return { state: 'pending' };
    });

    const result = await preflightBatch({
      batch,
      run: { ...run, signal: controller.signal, pollMs: 60_000 },
    });

    expect(result).toEqual({ passed: false, aborted: true });
    expect(preflight).not.toHaveBeenCalled();
    expect(withSlot).not.toHaveBeenCalled();
  });

  it('checks locally, saying why, when CI is still pending after the wait cap', async () => {
    preflight.mockResolvedValueOnce(null);
    const { run, ci } = setup();
    ci.mockResolvedValue({ state: 'pending' });

    await expect(
      preflightBatch({ batch, run: { ...run, pollMs: 1, maxWaitMs: 2 } }),
    ).resolves.toEqual({ passed: true });

    expect(preflight).toHaveBeenCalledOnce();
    expect(console.log).toHaveBeenCalledWith(expect.stringContaining('still pending'));
  });

  it('checks locally when the repo has no checks', async () => {
    preflight.mockResolvedValueOnce(null);
    const { run } = setup({ state: 'none' });

    await expect(preflightBatch({ batch, run })).resolves.toEqual({ passed: true });
    expect(preflight).toHaveBeenCalledOnce();
  });

  it('reads no CI result when the batch skips the preflight', async () => {
    const { run, ci } = setup({ state: 'red', failing: ['test'], url: 'u' });

    await expect(preflightBatch({ batch: { ...batch, skip: true }, run })).resolves.toEqual({
      passed: true,
    });
    expect(ci).not.toHaveBeenCalled();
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
