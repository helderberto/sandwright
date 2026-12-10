import { newBatch } from '#/batches';
import { createResumeDeps, type ResumeActions } from './create-resume-deps.ts';

const watch = (argv: readonly string[]) =>
  newBatch({
    id: '20261210-1656',
    pid: 4242,
    cwd: '/',
    argv,
    options: { parallel: 2, merge: true, budgetMs: null, watch: true },
    runIds: [],
    resume: null,
    now: '2026-12-10T16:56:00.000Z',
  });

const fakeActions = (overrides: Partial<ResumeActions> = {}) =>
  ({
    logsDir: '/logs',
    now: () => new Date('2026-12-10T17:00:00.000Z'),
    lockStart: vi.fn(async () => '/locks/a'),
    unlockStart: vi.fn(async () => {}),
    spawnRun: vi.fn(async () => 99),
    inspectProcess: vi.fn(async () => ({
      kind: 'found' as const,
      command: 'node sandwright run',
      startedAt: null,
    })),
    ...overrides,
  }) as unknown as ResumeActions;

const depsFor = (actions: ResumeActions) =>
  createResumeDeps({
    batchesDir: '/batches',
    actions,
    publish: async () => '',
    settle: async () => {},
    log: () => {},
  });

const resume = { count: 1, gapMs: 5 };

describe('createResumeDeps startWatch', () => {
  it('adds the run command to a batch saved without it', async () => {
    const actions = fakeActions();

    await depsFor(actions).startWatch({
      batch: watch(['--issues', '--watch', '--repo', '/home/me/app']),
      resume,
    });

    expect(actions.spawnRun).toHaveBeenCalledWith(
      expect.objectContaining({ argv: ['run', '--issues', '--watch', '--repo', '/home/me/app'] }),
    );
  });

  it('keeps the run command of a batch saved with it', async () => {
    const actions = fakeActions();

    await depsFor(actions).startWatch({ batch: watch(['run', '--issues', '--watch']), resume });

    expect(actions.spawnRun).toHaveBeenCalledWith(
      expect.objectContaining({ argv: ['run', '--issues', '--watch'] }),
    );
  });

  it('fails when the restarted watch is gone by the time it settles', async () => {
    const actions = fakeActions({ inspectProcess: vi.fn(async () => ({ kind: 'gone' as const })) });

    const result = await depsFor(actions).startWatch({ batch: watch(['run']), resume });

    expect(result).toMatchObject({ ok: false, reason: expect.stringContaining('exited') });
  });

  it('reports the pid when the restarted watch is still running', async () => {
    const result = await depsFor(fakeActions()).startWatch({ batch: watch(['run']), resume });

    expect(result).toMatchObject({ ok: true, message: expect.stringContaining('pid 99') });
  });
});
