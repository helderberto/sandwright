import { shortRunId, triageRuns, type RunRecord, type RunTriage } from '#/shared';
import { fakeRun } from '#/test-support';
import { filterRuns, formatRun, runSummary } from './run-view.ts';

const record = fakeRun();

const ALONE: RunTriage = { attention: false, needsYou: null, earlier: [], supersededBy: null };

describe('filterRuns', () => {
  const runs: readonly RunRecord[] = [
    { ...record, id: 'a', brief: 'a.md', status: 'failed', error: 'boom' },
    { ...record, id: 'b', brief: 'b.md', status: 'done', repo: '/home/me/code/api' },
    { ...record, id: 'c', brief: 'c.md', status: 'incomplete' },
    { ...record, id: 'd', brief: 'd.md', status: 'interrupted' },
    { ...record, id: 'e', brief: 'e.md', status: 'done', error: 'Not published: gh failed' },
    { ...record, id: 'f', brief: 'f.md', status: 'stopped' },
    { ...record, id: 'g', brief: 'g.md', status: 'running' },
    { ...record, id: 'h', brief: 'h.md', status: 'blocked', error: 'Needs a token.' },
  ];
  const ids = (input: Omit<Parameters<typeof filterRuns>[0], 'triage'>) =>
    filterRuns({ ...input, triage: triageRuns({ runs: input.runs }) }).map(({ id }) => id);

  it('keeps every run without filters', () => {
    expect(ids({ runs })).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']);
  });

  it('keeps runs with the status given', () => {
    expect(ids({ runs, status: 'done' })).toEqual(['b', 'e']);
  });

  it('reads needs_attention as the dashboard does: ended short, or done and held at publish', () => {
    expect(ids({ runs, status: 'needs_attention' })).toEqual(['a', 'c', 'd', 'e', 'f', 'h']);
  });

  it('keeps one run a task in needs_attention, and drops a run a later one superseded', () => {
    const tries: readonly RunRecord[] = [
      {
        ...record,
        id: 'a2',
        brief: 'a.md',
        status: 'failed',
        queuedAt: '2026-12-05T02:00:00.000Z',
      },
      { ...record, id: 'a1', brief: 'a.md', status: 'failed' },
      { ...record, id: 'b2', brief: 'b.md', status: 'done', queuedAt: '2026-12-05T02:00:00.000Z' },
      { ...record, id: 'b1', brief: 'b.md', status: 'stopped' },
    ];

    expect(ids({ runs: tries, status: 'needs_attention' })).toEqual(['a2']);
  });

  it('matches a repo by its folder name or its path', () => {
    expect(ids({ runs, repo: 'api' })).toEqual(['b']);
    expect(ids({ runs, repo: '/home/me/code/api/' })).toEqual(['b']);
    expect(ids({ runs, repo: 'code' })).toEqual([]);
  });

  it('combines the filters', () => {
    expect(ids({ runs, repo: 'app', status: 'done' })).toEqual(['e']);
  });
});

describe('runSummary', () => {
  it('keeps what triage needs, without the brief, log path or pid', () => {
    expect(runSummary(record, ALONE)).toEqual({
      id: 'sandwright-fix-login-s1',
      shortId: shortRunId('sandwright-fix-login-s1'),
      batchId: 's1',
      name: 'fix-login',
      issue: null,
      repo: '/home/me/code/app',
      branch: 'sandwright/fix-login-s1',
      status: 'done',
      model: 'claude-opus-5-5',
      queuedAt: '2026-12-05T01:00:00.000Z',
      startedAt: '2026-12-05T01:00:01.000Z',
      finishedAt: '2026-12-05T01:30:00.000Z',
      commits: 2,
      error: null,
      cause: null,
      prUrl: null,
      phase: null,
      activity: null,
      origin: null,
      earlierTries: 0,
      supersededBy: null,
      needsYou: null,
      estimatedCostUsd: null,
    });
  });

  it("sums the run's estimated cost over its passes", () => {
    const pass = {
      number: 1,
      reason: 'first',
      prompt: 'Fix it.',
      startedAt: '2026-12-05T01:00:01.000Z',
      endedAt: null,
      ended: null,
      contextSize: null,
    } as const;
    const run = runSummary(
      {
        ...record,
        passes: [
          { ...pass, costUsd: 0.5 },
          { ...pass, number: 2, costUsd: 0.25 },
        ],
      },
      ALONE,
    );

    expect(run.estimatedCostUsd).toBe(0.75);
    expect(formatRun(run)).toContain(' · est. $0.75 at list price');
  });

  it("explains the error with the batch's budget", () => {
    const run = runSummary(
      {
        ...record,
        status: 'stopped',
        error: 'Budget exceeded',
        batch: {
          position: 1,
          size: 1,
          merge: true,
          budgetEndsAt: null,
          budget: { ms: 7_200_000, source: 'machine' },
        },
      },
      ALONE,
    );

    expect(run.cause).toMatchObject({
      title: "The batch's time budget (2h, from the machine config) ran out",
      action: 'Continue, to pick up from its branch',
    });
  });
});

describe('formatRun', () => {
  it('puts a run on one line, with its error and pull request below', () => {
    const text = formatRun(
      runSummary(
        {
          ...record,
          status: 'failed',
          issue: { number: 42, title: 'Sort' },
          error: 'Budget exceeded',
          prUrl: 'https://github.com/me/app/pull/9',
        },
        ALONE,
      ),
    );

    expect(text).toBe(
      [
        `- ${shortRunId('sandwright-fix-login-s1')} sandwright-fix-login-s1 [failed] fix-login (issue #42: Sort) · repo app · branch sandwright/fix-login-s1 · claude-opus-5-5 · queued 2026-12-05T01:00:00.000Z · finished 2026-12-05T01:30:00.000Z · 2 commits`,
        "  cause: The batch's time budget ran out. Continue, to pick up from its branch",
        '  error: Budget exceeded',
        '  pr: https://github.com/me/app/pull/9',
      ].join('\n'),
    );
  });

  it('names what started the run', () => {
    const text = formatRun(runSummary({ ...record, origin: 'retry' }, ALONE));

    expect(text).toContain(' · origin retry · ');
  });

  it("shows a running run's phase, and what its agent is doing now", () => {
    const text = formatRun(
      runSummary(
        {
          ...record,
          status: 'running',
          finishedAt: null,
          commits: null,
          phase: 'working',
          activity: 'Editing src/x.ts',
        },
        ALONE,
      ),
    );

    expect(text).toBe(
      [
        `- ${shortRunId('sandwright-fix-login-s1')} sandwright-fix-login-s1 [running (working)] fix-login · repo app · branch sandwright/fix-login-s1 · claude-opus-5-5 · queued 2026-12-05T01:00:00.000Z`,
        '  now: Editing src/x.ts',
      ].join('\n'),
    );
  });

  it('counts earlier tries, and says what superseded a run', () => {
    const triage: RunTriage = {
      attention: false,
      needsYou: null,
      earlier: [{ id: 'old', status: 'failed', queuedAt: '2026-12-05T00:00:00.000Z' }],
      supersededBy: { runId: 'new', url: 'https://github.com/me/app/pull/9' },
    };

    const text = formatRun(runSummary({ ...record, status: 'stopped', commits: null }, triage));

    expect(text).toBe(
      [
        `- ${shortRunId('sandwright-fix-login-s1')} sandwright-fix-login-s1 [stopped] fix-login · repo app · branch sandwright/fix-login-s1 · claude-opus-5-5 · queued 2026-12-05T01:00:00.000Z · finished 2026-12-05T01:30:00.000Z · 1 earlier try`,
        '  superseded by: new https://github.com/me/app/pull/9',
      ].join('\n'),
    );
  });

  it('leaves out what a queued run has yet to record', () => {
    const text = formatRun(
      runSummary(
        { ...record, status: 'queued', startedAt: null, finishedAt: null, commits: null },
        ALONE,
      ),
    );

    expect(text).toBe(
      `- ${shortRunId('sandwright-fix-login-s1')} sandwright-fix-login-s1 [queued] fix-login · repo app · branch sandwright/fix-login-s1 · claude-opus-5-5 · queued 2026-12-05T01:00:00.000Z`,
    );
  });
});
