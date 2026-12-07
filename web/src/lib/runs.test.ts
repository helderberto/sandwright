import { shortRunId } from '#/shared';

import { makeRun } from '@/test-support/make-run';

import {
  attentionBreakdown,
  filterRuns,
  groupByBatch,
  isRunTab,
  matchesTab,
  needsAttention,
  repoName,
  runTitle,
  summarize,
  tabCounts,
  totalCommits,
} from './runs';

describe('needsAttention', () => {
  it('flags failed, incomplete, interrupted and stopped runs', () => {
    expect(
      (['failed', 'incomplete', 'interrupted', 'stopped'] as const).map((status) =>
        needsAttention(makeRun({ status })),
      ),
    ).toEqual([true, true, true, true]);
  });

  it('leaves queued, running, paused and done runs alone', () => {
    expect(needsAttention(makeRun({ status: 'queued' }))).toBe(false);
    expect(needsAttention(makeRun({ status: 'paused' }))).toBe(false);
    expect(needsAttention(makeRun({ status: 'running' }))).toBe(false);
    expect(needsAttention(makeRun({ status: 'done' }))).toBe(false);
  });

  it('leaves out an earlier try or a superseded run, as the server triaged it', () => {
    const triage = { attention: false, earlier: [], supersededBy: { runId: 'b', url: null } };

    expect(needsAttention(makeRun({ status: 'failed', triage }))).toBe(false);
  });
});

describe('summarize', () => {
  it('counts running, queued, done and runs that need attention', () => {
    const runs = [
      makeRun({ status: 'running' }),
      makeRun({ status: 'running' }),
      makeRun({ status: 'queued' }),
      makeRun({ status: 'done' }),
      makeRun({ status: 'failed' }),
      makeRun({ status: 'stopped' }),
      makeRun({ status: 'incomplete' }),
      makeRun({ status: 'interrupted' }),
    ];

    expect(summarize(runs)).toEqual({ running: 2, queued: 1, done: 1, attention: 4 });
  });

  it('counts nothing without runs', () => {
    expect(summarize([])).toEqual({ running: 0, queued: 0, done: 0, attention: 0 });
  });
});

describe('runTitle', () => {
  it('names a run by its issue when it has one', () => {
    const run = makeRun({ issue: { number: 670, title: 'Businesses sort in the API' } });

    expect(runTitle(run)).toBe('#670 Businesses sort in the API');
  });

  it('falls back to the run name', () => {
    expect(runTitle(makeRun({ name: 'dark-mode.md' }))).toBe('dark-mode.md');
  });
});

describe('repoName', () => {
  it('takes the last folder of the path', () => {
    expect(repoName('/Users/me/code/my-app')).toBe('my-app');
  });

  it('ignores a trailing slash', () => {
    expect(repoName('/Users/me/code/my-app/')).toBe('my-app');
  });

  it('reads Windows paths', () => {
    expect(repoName('C:\\code\\my-app')).toBe('my-app');
  });
});

describe('matchesTab', () => {
  it('keeps every run on the all tab', () => {
    expect(matchesTab(makeRun({ status: 'failed' }), 'all')).toBe(true);
  });

  it('keeps queued and running runs on the running tab', () => {
    expect(matchesTab(makeRun({ status: 'running' }), 'running')).toBe(true);
    expect(matchesTab(makeRun({ status: 'queued' }), 'running')).toBe(true);
    expect(matchesTab(makeRun({ status: 'paused' }), 'running')).toBe(true);
    expect(matchesTab(makeRun({ status: 'done' }), 'running')).toBe(false);
  });

  it('keeps every run that ended on the finished tab', () => {
    expect(matchesTab(makeRun({ status: 'done' }), 'finished')).toBe(true);
    expect(matchesTab(makeRun({ status: 'failed' }), 'finished')).toBe(true);
    expect(matchesTab(makeRun({ status: 'running' }), 'finished')).toBe(false);
  });

  it('keeps runs that need attention on the attention tab', () => {
    expect(matchesTab(makeRun({ status: 'incomplete' }), 'attention')).toBe(true);
    expect(matchesTab(makeRun({ status: 'done' }), 'attention')).toBe(false);
  });
});

describe('filterRuns', () => {
  const runs = [
    makeRun({ id: 'a', name: 'dark-mode.md', status: 'running' }),
    makeRun({
      id: 'b',
      name: 'issue-670',
      branch: 'sandwright/issue-670',
      repo: '/Users/me/code/api',
      issue: { number: 670, title: 'Businesses sort in the API' },
      status: 'failed',
    }),
    makeRun({ id: 'c', name: 'readme.md', branch: 'docs/readme', status: 'done' }),
  ];
  const ids = (found: ReturnType<typeof filterRuns>) => found.map((run) => run.id);

  it('filters by tab', () => {
    expect(ids(filterRuns(runs, { tab: 'attention', query: '' }))).toEqual(['b']);
  });

  it('searches the name, case-insensitively', () => {
    expect(ids(filterRuns(runs, { tab: 'all', query: 'DARK' }))).toEqual(['a']);
  });

  it('searches the branch, the repo and the issue', () => {
    expect(ids(filterRuns(runs, { tab: 'all', query: 'docs/' }))).toEqual(['c']);
    expect(ids(filterRuns(runs, { tab: 'all', query: 'api' }))).toEqual(['b']);
    expect(ids(filterRuns(runs, { tab: 'all', query: 'businesses' }))).toEqual(['b']);
    expect(ids(filterRuns(runs, { tab: 'all', query: '#670' }))).toEqual(['b']);
  });

  it('searches the short id by prefix', () => {
    expect(ids(filterRuns(runs, { tab: 'all', query: shortRunId('b').slice(0, 4) }))).toEqual([
      'b',
    ]);
    expect(ids(filterRuns(runs, { tab: 'all', query: shortRunId('b').toUpperCase() }))).toEqual([
      'b',
    ]);
    expect(ids(filterRuns(runs, { tab: 'all', query: shortRunId('b').slice(1) }))).toEqual([]);
  });

  it('ignores surrounding whitespace in the query', () => {
    expect(ids(filterRuns(runs, { tab: 'all', query: '  readme ' }))).toEqual(['c']);
  });

  it('combines the tab and the query', () => {
    expect(ids(filterRuns(runs, { tab: 'running', query: 'readme' }))).toEqual([]);
  });
});

describe('groupByBatch', () => {
  it('groups runs by batch, newest batch first', () => {
    const runs = [
      makeRun({ id: 'old-1', batchId: 'old', queuedAt: '2026-01-10T09:00:00.000Z' }),
      makeRun({ id: 'new-1', batchId: 'new', queuedAt: '2026-01-10T11:00:00.000Z' }),
      makeRun({ id: 'old-2', batchId: 'old', queuedAt: '2026-01-10T09:00:01.000Z' }),
    ];

    const batches = groupByBatch(runs);

    expect(batches.map((batch) => batch.batchId)).toEqual(['new', 'old']);
    expect(batches[1]?.runs.map((run) => run.id)).toEqual(['old-1', 'old-2']);
  });

  it('dates each batch by its first queued run', () => {
    const runs = [
      makeRun({ batchId: 'b', queuedAt: '2026-01-10T09:00:05.000Z' }),
      makeRun({ batchId: 'b', queuedAt: '2026-01-10T09:00:00.000Z' }),
    ];

    expect(groupByBatch(runs)[0]?.queuedAt).toBe('2026-01-10T09:00:00.000Z');
  });

  it('returns no batches without runs', () => {
    expect(groupByBatch([])).toEqual([]);
  });
});

describe('attentionBreakdown', () => {
  it('lists each status that needs attention with its count', () => {
    const runs = [
      makeRun({ status: 'failed' }),
      makeRun({ status: 'failed' }),
      makeRun({ status: 'stopped' }),
      makeRun({ status: 'blocked' }),
      makeRun({ status: 'done' }),
    ];

    expect(attentionBreakdown(runs)).toBe('2 failed · 1 blocked · 1 stopped');
  });

  it('is empty when nothing needs attention', () => {
    expect(attentionBreakdown([makeRun({ status: 'done' })])).toBe('');
  });
});

describe('totalCommits', () => {
  it('adds up the commits of the runs it is given', () => {
    const runs = [makeRun({ commits: 2 }), makeRun({ commits: null }), makeRun({ commits: 5 })];

    expect(totalCommits(runs)).toBe(7);
  });
});

describe('tabCounts', () => {
  it('counts the runs on each tab', () => {
    const runs = [
      makeRun({ status: 'running' }),
      makeRun({ status: 'queued' }),
      makeRun({ status: 'done' }),
      makeRun({ status: 'failed' }),
    ];

    expect(tabCounts(runs)).toEqual({
      all: 4,
      running: 2,
      finished: 2,
      attention: 1,
      reviews: 0,
    });
  });
});

describe('isRunTab', () => {
  it('accepts the five tabs only', () => {
    expect(['all', 'running', 'finished', 'attention', 'reviews'].every(isRunTab)).toBe(true);
    expect(isRunTab('queued')).toBe(false);
  });
});
