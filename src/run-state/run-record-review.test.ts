import { runRecord } from '#/test-support';
import { finishedRecord, queuedRecord } from './run-record.ts';

describe('run records, with reviews', () => {
  it('starts with no review rounds', () => {
    const { reviews } = queuedRecord({
      job: {
        ...runRecord(),
        agent: 'claude-code' as const,
        note: undefined,
        issue: null,
        review: false,
        reviewModel: 'claude-sonnet-5-5',
      },
      run: {
        batchId: 's1',
        pid: 1,
        now: '2026-12-05T09:30:00.000Z',
        base: null,
        batch: null,
        lineage: null,
        resume: null,
        origin: 'brief',
      },
    });

    expect(reviews).toEqual([]);
  });

  it.each([
    [true, 'claude-sonnet-5-5'],
    [false, null],
  ])('records the reviewer model when review is %s', (review, reviewModel) => {
    const record = queuedRecord({
      job: {
        ...runRecord(),
        agent: 'claude-code' as const,
        note: undefined,
        issue: null,
        review,
        reviewModel: 'claude-sonnet-5-5',
      },
      run: {
        batchId: 's1',
        pid: 1,
        now: '2026-12-05T09:30:00.000Z',
        base: null,
        batch: null,
        lineage: null,
        resume: null,
        origin: 'brief',
      },
    });

    expect(record.reviewModel).toBe(reviewModel);
  });

  it.each([
    [true, 'codex', 'codex'],
    [true, undefined, 'claude-code'],
    [false, 'codex', null],
  ] as const)(
    'records the reviewer agent: review %s, reviewAgent %s gives %s',
    (review, reviewAgent, recorded) => {
      const record = queuedRecord({
        job: {
          ...runRecord(),
          agent: 'claude-code' as const,
          note: undefined,
          issue: null,
          review,
          reviewAgent,
          reviewModel: 'm',
        },
        run: {
          batchId: 's1',
          pid: 1,
          now: '2026-12-05T09:30:00.000Z',
          base: null,
          batch: null,
          lineage: null,
          resume: null,
          origin: 'brief',
        },
      });

      expect(record.reviewAgent).toBe(recorded);
    },
  );

  it('is incomplete, as review not passed, when the reviewer never approved', () => {
    const record = runRecord({ status: 'running' });

    expect(
      finishedRecord({
        record,
        outcome: { commits: 2, completed: false, reviewNotPassed: true },
        aborted: false,
        now: '2026-12-05T10:00:00.000Z',
      }),
    ).toMatchObject({ status: 'incomplete', commits: 2, error: 'Review not passed' });
  });

  it('keeps an approved proposal in the record of a done run', () => {
    const proposal = 'Set `timeout-minutes: 30` in `.github/workflows/ci.yml`.';

    expect(
      finishedRecord({
        record: runRecord({ status: 'running' }),
        outcome: { commits: 1, completed: true, proposal },
        aborted: false,
        now: '2026-12-05T10:00:00.000Z',
      }),
    ).toMatchObject({ status: 'done', proposal });
  });

  it("keeps the fail-first step's result in the record", () => {
    expect(
      finishedRecord({
        record: runRecord({ status: 'running' }),
        outcome: { commits: 1, completed: true, failFirst: { failed: 3, total: 4 } },
        aborted: false,
        now: '2026-12-05T10:00:00.000Z',
      }),
    ).toMatchObject({ failFirst: { failed: 3, total: 4 } });
  });

  it('has no proposal when the run made none', () => {
    const record = finishedRecord({
      record: runRecord({ status: 'running' }),
      outcome: { commits: 1, completed: true },
      aborted: false,
      now: '2026-12-05T10:00:00.000Z',
    });

    expect(record.proposal).toBeNull();
  });
});
