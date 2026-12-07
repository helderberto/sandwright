import { makeRun } from '@/test-support/make-run';

import { badgeColor } from './project-card';
import { filterByProject, groupProjects, projectsFrom, railOrder, railTotals } from './projects';

const runsIn = (...repos: readonly string[]) =>
  repos.map((repo, index) => makeRun({ id: `run-${index}`, repo }));

describe('filterByProject', () => {
  const runs = runsIn('/code/corpore', '/code/web', '/code/corpore');

  it('keeps only the runs of the chosen repo', () => {
    expect(filterByProject(runs, '/code/corpore').map((run) => run.id)).toEqual(['run-0', 'run-2']);
  });

  it('keeps every run with no project chosen', () => {
    expect(filterByProject(runs, null)).toEqual(runs);
  });
});

describe('projectsFrom', () => {
  const now = Date.parse('2026-01-10T12:00:00.000Z');
  const at = (iso: string) => ({ queuedAt: iso, startedAt: iso, finishedAt: iso });
  const recent = at('2026-01-10T11:00:00.000Z');

  it('counts running, queued and needs-attention runs per repo', () => {
    const runs = [
      makeRun({ id: 'a', repo: '/code/api', status: 'running', finishedAt: null }),
      makeRun({ id: 'b', repo: '/code/api', status: 'queued', startedAt: null, finishedAt: null }),
      makeRun({ id: 'c', repo: '/code/api', status: 'failed', ...recent }),
      makeRun({ id: 'd', repo: '/code/api', status: 'stopped', ...recent }),
      makeRun({ id: 'e', repo: '/code/web', status: 'done', ...recent }),
    ];
    expect(
      projectsFrom({ runs, now }).map(({ label, running, queued, attention }) => ({
        label,
        running,
        queued,
        attention,
      })),
    ).toEqual([
      { label: 'api', running: 1, queued: 1, attention: 2 },
      { label: 'web', running: 0, queued: 0, attention: 0 },
    ]);
  });

  it("gives the progress of the repo's current batch", () => {
    const runs = [
      makeRun({ id: 'old', batchId: 'b1', repo: '/code/api', ...at('2026-01-10T08:00:00.000Z') }),
      makeRun({ id: 'a', batchId: 'b2', repo: '/code/api', ...recent }),
      makeRun({ id: 'b', batchId: 'b2', repo: '/code/api', status: 'failed', ...recent }),
      makeRun({ id: 'c', batchId: 'b2', repo: '/code/api', status: 'running', finishedAt: null }),
    ];
    expect(projectsFrom({ runs, now })[0]?.batch).toEqual({ finished: 2, size: 3 });
  });

  it('gives no batch progress once the current batch is over', () => {
    expect(
      projectsFrom({ runs: [makeRun({ repo: '/code/api', ...recent })], now })[0]?.batch,
    ).toBeNull();
  });

  it("gives the time of the repo's latest activity", () => {
    const runs = [
      makeRun({ id: 'a', repo: '/code/api', ...at('2026-01-09T09:00:00.000Z') }),
      makeRun({ id: 'b', repo: '/code/api', ...recent, finishedAt: '2026-01-10T11:30:00.000Z' }),
    ];
    expect(projectsFrom({ runs, now })[0]?.lastActive).toBe('2026-01-10T11:30:00.000Z');
  });

  it('counts a repo with a running run as active now', () => {
    const runs = [makeRun({ repo: '/code/api', status: 'running', finishedAt: null })];
    expect(projectsFrom({ runs, now })[0]?.lastActive).toBe(new Date(now).toISOString());
  });

  it('keeps repos with no runs in the last seven days', () => {
    const runs = [
      makeRun({ id: 'a', repo: '/code/old', ...at('2026-01-03T11:00:00.000Z') }),
      makeRun({ id: 'b', repo: '/code/api', ...recent }),
    ];
    expect(projectsFrom({ runs, now }).map((project) => project.label)).toEqual(['api', 'old']);
  });

  it('gives each card its state, state line, outcome strip and badge', () => {
    const runs = [
      makeRun({
        id: 'a',
        repo: '/code/my-api',
        status: 'running',
        phase: 'checking',
        finishedAt: null,
      }),
      makeRun({ id: 'b', repo: '/code/my-api', ...recent }),
    ];
    expect(projectsFrom({ runs, now })[0]).toMatchObject({
      state: 'running',
      line: '1 agent · checking',
      outcomes: [{ runId: 'b', outcome: 'done' }],
      badge: { letters: 'MA', color: badgeColor('/code/my-api') },
    });
  });

  it('reads a project as watching while a live watch ran its runs', () => {
    const runs = [makeRun({ batchId: 'w1', repo: '/code/api', ...recent })];
    const watches = [
      { batchId: 'w1', nextCheckAt: '2026-01-10T12:04:00.000Z', repo: '/r', dailyBudgetMs: null },
    ];
    expect(projectsFrom({ runs, now, watches })[0]).toMatchObject({
      state: 'watching',
      line: 'next check in 4m',
    });
  });

  it('gives the same badge color for a path every time', () => {
    const runs = [makeRun({ repo: '/code/api', ...recent })];
    expect(projectsFrom({ runs, now })[0]?.badge.color).toBe(
      projectsFrom({ runs: [...runs, makeRun({ id: 'x', repo: '/code/web' })], now })[0]?.badge
        .color,
    );
  });

  it('keeps the outcome strip to the last 12 finished runs', () => {
    const runs = Array.from({ length: 15 }, (_, index) =>
      makeRun({ id: `r${index}`, name: `t${index}.md`, repo: '/code/api', ...recent }),
    );
    expect(projectsFrom({ runs, now })[0]?.outcomes).toHaveLength(12);
  });

  it('adds path segments to tell same-named folders apart', () => {
    const runs = [
      makeRun({ id: 'a', repo: '/work/api', ...recent }),
      makeRun({ id: 'b', repo: '/personal/api', ...recent }),
    ];
    expect(projectsFrom({ runs, now }).map((project) => project.label)).toEqual([
      'personal/api',
      'work/api',
    ]);
  });
});

describe('groupProjects', () => {
  const now = Date.parse('2026-01-10T12:00:00.000Z');
  const when = (iso: string) => ({ queuedAt: iso, startedAt: iso, finishedAt: iso });
  const failed = (id: string, repo: string) =>
    makeRun({ id, name: `${id}.md`, repo, status: 'failed', ...when('2026-01-10T11:00:00Z') });
  const runs = [
    failed('a1', '/code/alpha'),
    failed('b1', '/code/beta'),
    failed('b2', '/code/beta'),
    makeRun({ id: 'r', repo: '/code/run', status: 'running', finishedAt: null }),
    makeRun({ id: 'p', repo: '/code/pause', status: 'paused', finishedAt: null }),
    makeRun({ id: 'i1', repo: '/code/idle-old', ...when('2026-01-09T10:00:00Z') }),
    makeRun({ id: 'i2', repo: '/code/idle-new', ...when('2026-01-10T10:00:00Z') }),
    makeRun({ id: 'q', repo: '/code/quiet', ...when('2026-01-01T10:00:00Z') }),
  ];
  const groups = () =>
    groupProjects({ projects: projectsFrom({ runs, now }), now }).map(
      ({ key, title, projects }) => ({
        key,
        title,
        labels: projects.map((project) => project.label),
      }),
    );

  it('groups Needs you (most first), Active, Idle (latest first), then Quiet', () => {
    expect(groups()).toEqual([
      { key: 'attention', title: 'Needs you', labels: ['beta', 'alpha'] },
      { key: 'active', title: 'Active', labels: ['pause', 'run'] },
      { key: 'idle', title: 'Idle', labels: ['idle-new', 'idle-old'] },
      { key: 'quiet', title: 'Quiet', labels: ['quiet'] },
    ]);
  });

  it('leaves out a group with no projects', () => {
    const only = projectsFrom({ runs: runs.slice(3, 4), now });
    expect(groupProjects({ projects: only, now }).map(({ key }) => key)).toEqual(['active']);
  });

  it('puts pinned projects first, in the order pinned, and out of their groups', () => {
    const pinned = groupProjects({
      projects: projectsFrom({ runs, now }),
      now,
      pins: ['/code/quiet', '/code/gone', '/code/beta'],
    }).map(({ key, projects }) => [key, projects.map((project) => project.label)]);

    expect(pinned).toEqual([
      ['pinned', ['quiet', 'beta']],
      ['attention', ['alpha']],
      ['active', ['pause', 'run']],
      ['idle', ['idle-new', 'idle-old']],
    ]);
  });
});

describe('railOrder', () => {
  it('lists repos as the rail shows them, pinned first', () => {
    const now = Date.parse('2026-01-10T12:00:00.000Z');
    const runs = [
      makeRun({ id: 'a', repo: '/code/a', status: 'running', finishedAt: null }),
      makeRun({ id: 'b', name: 'b.md', repo: '/code/b', status: 'failed' }),
      makeRun({ id: 'c', repo: '/code/c' }),
    ];

    expect(railOrder({ runs, now, pins: [] })).toEqual(['/code/b', '/code/a', '/code/c']);
    expect(railOrder({ runs, now, pins: ['/code/c'] })).toEqual(['/code/c', '/code/b', '/code/a']);
  });
});

describe('railTotals', () => {
  it('sums what runs and what needs you', () => {
    const now = Date.parse('2026-01-10T12:00:00.000Z');
    const runs = [
      makeRun({ id: 'a', repo: '/code/a', status: 'running', finishedAt: null }),
      makeRun({ id: 'b', name: 'b.md', repo: '/code/b', status: 'failed' }),
    ];
    expect(railTotals(projectsFrom({ runs, now }))).toBe('1 running · 1 needs you');
    expect(railTotals([])).toBe('');
  });
});
