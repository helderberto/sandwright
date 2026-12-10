import { queuedRecord } from '#/run-state';
import { NotStartedError, RUN_STATUS, type Job, type RunContext, type RunRecord } from '#/shared';
import { BUDGET_GRACE_MS } from './constants.ts';
import { runJobs } from './run-jobs.ts';

vi.mock('#/actions', async (importOriginal) => ({
  ...(await importOriginal<typeof import('#/actions')>()),
  watchControl: () => ({ close: () => {} }),
  takeStopRequests: async () => [],
}));

vi.mock('#/pause', async (importOriginal) => ({
  ...(await importOriginal<typeof import('#/pause')>()),
  waitForResume: async () => {},
  runPastLimits: (_limits: unknown, attempt: (resumed: boolean) => Promise<unknown>) =>
    attempt(false),
}));

vi.mock('#/slots', async (importOriginal) => ({
  ...(await importOriginal<typeof import('#/slots')>()),
  withSlot: (_options: unknown, work: (slot: number) => Promise<unknown>) => work(0),
}));

const since = '2026-12-05T09:30:00.000Z';

const job = (name: string) =>
  ({
    name,
    repo: '/home/me/app',
    brief: `/home/me/app/.sandwright/briefs/${name}.md`,
    branch: `sandwright/${name}-20261205-0930`,
    agent: 'claude-code',
    model: 'claude-opus-5-5',
    maxIterations: 10,
    logPath: `/home/me/.local/state/sandwright/logs/${name}-20261205-0930.log`,
    skillsDir: null,
    claudeHome: '/home/me/.cache/sandwright/claude-home',
    toolchainMounts: [],
    setup: [],
    checks: [],
    copyToWorktree: [],
    env: {},
    sandbox: 'sandwright',
    promptArgs: {},
    issue: null,
    pull: null,
    review: false,
    reviewModel: 'claude-opus-5-5',
    failFirst: null,
  }) satisfies Job;

const itemFor = (name: string) => ({
  job: job(name),
  record: queuedRecord({
    job: job(name),
    run: {
      batchId: '20261205-0930',
      pid: 4242,
      now: since,
      base: null,
      batch: null,
      lineage: null,
      resume: null,
      origin: 'brief',
    },
  }),
});

const settle = () => vi.advanceTimersByTimeAsync(0);

// The first run works until the test finishes it or its signal aborts. The second waits its turn.
const startBatch = () => {
  const budget = new AbortController();
  const done = Promise.withResolvers<{ commits: number; completed: boolean }>();
  const seen = new Map<string, AbortSignal>();
  const runner = vi.fn(async (input: Job, { signal }: RunContext) => {
    seen.set(input.name, signal);
    signal.addEventListener('abort', () => done.reject(signal.reason as Error), { once: true });
    return done.promise;
  });
  const save = vi.fn<(record: RunRecord) => Promise<void>>(async () => {});
  const tracked = runJobs({
    items: ['first', 'second'].map(itemFor),
    limit: 1,
    signal: new AbortController().signal,
    budget: budget.signal,
    runner,
    save,
    control: { dir: '/nowhere', since },
    slots: { dir: '/nowhere/slots', max: null },
    pause: { path: '/nowhere/pauses/claude.json' },
  });
  const lastSaved = (name: string) =>
    save.mock.calls.map(([record]) => record).findLast((record) => record.name === name);
  return { budget, done, seen, runner, tracked, lastSaved };
};

describe('runJobs budget', () => {
  it('never starts a queued run once the budget runs out, and records it as not started', async () => {
    vi.useFakeTimers();
    const { budget, done, runner, tracked, lastSaved } = startBatch();
    await settle();
    budget.abort(new DOMException('Budget', 'TimeoutError'));
    done.resolve({ commits: 2, completed: true });
    const [, second] = await tracked;
    expect(runner.mock.calls.map(([input]) => input.name)).toEqual(['first']);
    expect(second).toBeInstanceOf(NotStartedError);
    expect(lastSaved('second')).toMatchObject({
      status: RUN_STATUS.notStarted,
      startedAt: null,
      waitingFor: null,
    });
  });

  it('lets a running run finish its pass within the grace period', async () => {
    vi.useFakeTimers();
    const { budget, done, seen, tracked, lastSaved } = startBatch();
    await settle();
    budget.abort(new DOMException('Budget', 'TimeoutError'));
    await vi.advanceTimersByTimeAsync(BUDGET_GRACE_MS - 1);
    expect(seen.get('first')?.aborted).toBe(false);
    done.resolve({ commits: 2, completed: true });
    await tracked;
    expect(lastSaved('first')).toMatchObject({ status: RUN_STATUS.done });
  });

  it('stops a running run at the end of the grace period, as over budget', async () => {
    vi.useFakeTimers();
    const { budget, tracked, lastSaved } = startBatch();
    await settle();
    budget.abort(new DOMException('Budget', 'TimeoutError'));
    await vi.advanceTimersByTimeAsync(BUDGET_GRACE_MS);
    await tracked;
    expect(lastSaved('first')).toMatchObject({
      status: RUN_STATUS.stopped,
      error: 'Budget exceeded',
    });
  });
});
