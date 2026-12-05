import type { RunRecord } from '#/shared';
import { fakeRun } from '#/test-support';
import { filterRuns, formatRun, redactRecord, runSummary } from './run-view.ts';

const record = fakeRun();

describe('filterRuns', () => {
  const runs: readonly RunRecord[] = [
    { ...record, id: 'a', status: 'failed', error: 'boom' },
    { ...record, id: 'b', status: 'done', repo: '/home/me/code/api' },
    { ...record, id: 'c', status: 'incomplete' },
    { ...record, id: 'd', status: 'interrupted' },
    { ...record, id: 'e', status: 'done', error: 'Not published: gh failed' },
    { ...record, id: 'f', status: 'stopped' },
    { ...record, id: 'g', status: 'running' },
  ];
  const ids = (input: Parameters<typeof filterRuns>[0]) => filterRuns(input).map(({ id }) => id);

  it('keeps every run without filters', () => {
    expect(ids({ runs })).toEqual(['a', 'b', 'c', 'd', 'e', 'f', 'g']);
  });

  it('keeps runs with the status given', () => {
    expect(ids({ runs, status: 'done' })).toEqual(['b', 'e']);
  });

  it('reads needs_attention as failed, incomplete, interrupted, or done with an error', () => {
    expect(ids({ runs, status: 'needs_attention' })).toEqual(['a', 'c', 'd', 'e']);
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

describe('redactRecord', () => {
  it('masks secrets in the text fields an agent can write to', () => {
    const redacted = redactRecord({
      ...record,
      name: 'leak-ghp_abcdefghij1234',
      error: 'auth failed for sk-ant-abcdefghij',
      issue: { number: 7, title: 'Rotate AKIAABCDEFGHIJKLMNOP' },
    });

    expect(redacted).toMatchObject({
      name: 'leak-***',
      error: 'auth failed for ***',
      issue: { number: 7, title: 'Rotate ***' },
    });
  });
});

describe('runSummary', () => {
  it('keeps what triage needs, without the brief, log path or pid', () => {
    expect(runSummary(record)).toEqual({
      id: 'sandwright-fix-login-s1',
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
      prUrl: null,
    });
  });
});

describe('formatRun', () => {
  it('puts a run on one line, with its error and pull request below', () => {
    const text = formatRun(
      runSummary({
        ...record,
        status: 'failed',
        issue: { number: 42, title: 'Sort' },
        error: 'Budget exceeded',
        prUrl: 'https://github.com/me/app/pull/9',
      }),
    );

    expect(text).toBe(
      [
        '- sandwright-fix-login-s1 [failed] fix-login (issue #42: Sort) · repo app · branch sandwright/fix-login-s1 · claude-opus-5-5 · queued 2026-12-05T01:00:00.000Z · finished 2026-12-05T01:30:00.000Z · 2 commits',
        '  error: Budget exceeded',
        '  pr: https://github.com/me/app/pull/9',
      ].join('\n'),
    );
  });

  it('leaves out what a queued run has yet to record', () => {
    const text = formatRun(
      runSummary({ ...record, status: 'queued', startedAt: null, finishedAt: null, commits: null }),
    );

    expect(text).toBe(
      '- sandwright-fix-login-s1 [queued] fix-login · repo app · branch sandwright/fix-login-s1 · claude-opus-5-5 · queued 2026-12-05T01:00:00.000Z',
    );
  });
});
