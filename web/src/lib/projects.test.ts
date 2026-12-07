import { makeRun } from '@/test-support/make-run';

import { filterByProject, listProjects, projectsFrom } from './projects';

const runsIn = (...repos: readonly string[]) =>
  repos.map((repo, index) => makeRun({ id: `run-${index}`, repo }));

describe('listProjects', () => {
  it('names each repo by its folder', () => {
    expect(listProjects(runsIn('/Users/me/code/corpore'))).toEqual([
      { repo: '/Users/me/code/corpore', label: 'corpore' },
    ]);
  });

  it('lists a repo once however many runs it has', () => {
    expect(listProjects(runsIn('/code/corpore', '/code/corpore'))).toHaveLength(1);
  });

  it('sorts by name, ignoring case', () => {
    const labels = listProjects(runsIn('/code/zeta', '/code/Beta', '/code/alpha')).map(
      (project) => project.label,
    );
    expect(labels).toEqual(['alpha', 'Beta', 'zeta']);
  });

  it('shows enough of the path to tell same-named repos apart', () => {
    const labels = listProjects(
      runsIn('/Users/me/work/api', '/Users/me/personal/api', '/Users/me/code/web'),
    ).map((project) => project.label);
    expect(labels).toEqual(['personal/api', 'web', 'work/api']);
  });

  it('goes up as many folders as it takes', () => {
    const labels = listProjects(runsIn('/a/x/app', '/b/x/app')).map((project) => project.label);
    expect(labels).toEqual(['a/x/app', 'b/x/app']);
  });

  it('reads Windows paths', () => {
    expect(listProjects(runsIn('C:\\code\\corpore'))[0]?.label).toBe('corpore');
  });

  it('lists nothing without runs', () => {
    expect(listProjects([])).toEqual([]);
  });
});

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
      projectsFrom(runs, now).map(({ label, running, queued, attention }) => ({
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
    expect(projectsFrom(runs, now)[0]?.batch).toEqual({ finished: 2, size: 3 });
  });

  it('gives no batch progress once the current batch is over', () => {
    expect(projectsFrom([makeRun({ repo: '/code/api', ...recent })], now)[0]?.batch).toBeNull();
  });

  it("gives the time of the repo's latest activity", () => {
    const runs = [
      makeRun({ id: 'a', repo: '/code/api', ...at('2026-01-09T09:00:00.000Z') }),
      makeRun({ id: 'b', repo: '/code/api', ...recent, finishedAt: '2026-01-10T11:30:00.000Z' }),
    ];
    expect(projectsFrom(runs, now)[0]?.lastActive).toBe('2026-01-10T11:30:00.000Z');
  });

  it('counts a repo with a running run as active now', () => {
    const runs = [makeRun({ repo: '/code/api', status: 'running', finishedAt: null })];
    expect(projectsFrom(runs, now)[0]?.lastActive).toBe(new Date(now).toISOString());
  });

  it('leaves out repos with no runs in the last seven days', () => {
    const runs = [
      makeRun({ id: 'a', repo: '/code/old', ...at('2026-01-03T11:00:00.000Z') }),
      makeRun({ id: 'b', repo: '/code/api', ...recent }),
    ];
    expect(projectsFrom(runs, now).map((project) => project.label)).toEqual(['api']);
  });

  it('adds path segments to tell same-named folders apart', () => {
    const runs = [
      makeRun({ id: 'a', repo: '/work/api', ...recent }),
      makeRun({ id: 'b', repo: '/personal/api', ...recent }),
    ];
    expect(projectsFrom(runs, now).map((project) => project.label)).toEqual([
      'personal/api',
      'work/api',
    ]);
  });
});
