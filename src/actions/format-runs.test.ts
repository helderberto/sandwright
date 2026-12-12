import { shortRunId } from '#/shared';
import { runRecord } from '#/test-support';
import { formatRuns, runsJson } from './format-runs.ts';

const now = new Date('2026-12-05T12:00:00.000Z');

describe('formatRuns', () => {
  it('flags both running runs that changed the same file', () => {
    const diff = {
      files: [{ path: 'src/a.ts', added: 1, removed: 0 }],
      added: 1,
      removed: 0,
      compareUrl: null,
    };
    const lines = formatRuns({
      records: [
        runRecord({
          id: 'run-b',
          issue: { number: 13, title: 'b' },
          status: 'running',
          startedAt: '2026-12-05T11:40:00.000Z',
          diff,
        }),
        runRecord({
          id: 'run-a',
          issue: { number: 12, title: 'a' },
          status: 'running',
          startedAt: '2026-12-05T11:30:00.000Z',
          diff,
        }),
      ],
      now,
    });

    expect(lines[1]).toContain('running (overlaps #12)');
    expect(lines[2]).toContain('running (overlaps #13)');
  });

  it('lists each run on one line: short id, status, origin, task, branch and age, in columns', () => {
    const lines = formatRuns({
      records: [
        runRecord({
          id: 'sandwright-42-sort-20261205-1130',
          name: '42-sort',
          branch: 'sandwright/42-sort-20261205-1130',
          issue: { number: 42, title: 'Sort' },
          status: 'running',
          queuedAt: '2026-12-05T11:30:00.000Z',
          origin: 'watch',
        }),
        runRecord({ queuedAt: '2026-12-03T09:30:00.000Z' }),
      ],
      now,
    });

    expect(lines).toEqual([
      'ID      STATUS      ORIGIN  TASK       BRANCH                              AGE',
      `${shortRunId('sandwright-42-sort-20261205-1130')}  running     watch   #42        sandwright/42-sort-20261205-1130    30m`,
      `${shortRunId('sandwright-fix-login-20261205-0930')}  incomplete  -       fix-login  sandwright/fix-login-20261205-0930  2d`,
    ]);
  });

  it.each([
    ['2026-12-05T11:59:30.000Z', 'now'],
    ['2026-12-05T09:00:00.000Z', '3h'],
  ])('shows a run queued at %s as %s old', (queuedAt, age) => {
    const [, line] = formatRuns({ records: [runRecord({ queuedAt })], now });

    expect(line?.endsWith(`  ${age}`)).toBe(true);
  });

  it('shows the phase of a running run', () => {
    const [, line] = formatRuns({
      records: [runRecord({ status: 'running', phase: 'checking' })],
      now,
    });

    expect(line).toContain('  running (checking)  ');
  });

  it('shows a resolved run as resolved', () => {
    const [, line] = formatRuns({
      records: [runRecord({ status: 'failed', resolvedAt: '2026-12-05T11:00:00.000Z' })],
      now,
    });

    expect(line).toContain('  resolved  ');
  });

  it('shows a run a later run of its task replaced as superseded', () => {
    const lines = formatRuns({
      records: [
        runRecord({ id: 'b', status: 'done', queuedAt: '2026-12-05T11:00:00.000Z' }),
        runRecord({ id: 'a', status: 'stopped', queuedAt: '2026-12-05T10:00:00.000Z' }),
      ],
      now,
    });

    expect(lines[2]).toContain('  superseded  ');
  });

  it('shows a run whose issue is closed as superseded', () => {
    const issueUrl = 'https://github.com/me/app/issues/650';
    const lines = formatRuns({
      records: [runRecord({ status: 'blocked', issue: { number: 650, title: 'Sort' }, issueUrl })],
      now,
      closedIssues: [issueUrl],
    });

    expect(lines[1]).toContain('  superseded  ');
  });

  it("counts the earlier tries of a run's task", () => {
    const lines = formatRuns({
      records: [
        runRecord({ id: 'c', status: 'failed', queuedAt: '2026-12-05T11:00:00.000Z' }),
        runRecord({ id: 'b', status: 'failed', queuedAt: '2026-12-05T10:00:00.000Z' }),
        runRecord({ id: 'a', status: 'failed', queuedAt: '2026-12-05T09:00:00.000Z' }),
      ],
      now,
    });

    expect(lines[1]).toContain('  fix-login (2 earlier tries)  ');
    expect(lines[3]).toContain('  fix-login  ');
  });

  it('says when there are no runs', () => {
    expect(formatRuns({ records: [], now })).toEqual([
      'No runs in the last seven days. Start one with sandwright run.',
    ]);
  });
});

describe('runsJson', () => {
  it('adds what each run allows, and its triage', () => {
    const records = [
      runRecord({ id: 'b', status: 'failed', queuedAt: '2026-12-05T11:00:00.000Z' }),
      runRecord({ id: 'a', status: 'failed', queuedAt: '2026-12-05T10:00:00.000Z' }),
    ];

    const [latest, earlier] = runsJson({ records, isAlive: () => false });

    expect(latest).toMatchObject({
      id: 'b',
      shortId: shortRunId('b'),
      actions: ['continue', 'retry', 'discard', 'resolve'],
      triage: {
        attention: true,
        earlier: [{ id: 'a', status: 'failed', queuedAt: '2026-12-05T10:00:00.000Z' }],
        supersededBy: null,
      },
    });
    expect(earlier).toMatchObject({ id: 'a', triage: { attention: false } });
  });

  it('takes a run whose issue is closed out of Needs attention', () => {
    const issueUrl = 'https://github.com/me/app/issues/650';
    const records = [
      runRecord({ status: 'blocked', issue: { number: 650, title: 'Sort' }, issueUrl }),
    ];

    const [run] = runsJson({ records, isAlive: () => false, closedIssues: [issueUrl] });

    expect(run).toMatchObject({ triage: { attention: false, supersededBy: { url: issueUrl } } });
  });

  it('flags a done run held back at publish as needing attention, and lets it be resolved', () => {
    const held = runRecord({
      id: 'h',
      status: 'done',
      error: 'Not published: it changes .github/',
    });

    const [run] = runsJson({ records: [held], isAlive: () => false });

    expect(run).toMatchObject({ triage: { attention: true } });
    expect(run?.actions).toContain('resolve');
  });
});
