import { makeRun } from '@/test-support/make-run';

import { filterByProject, listProjects } from './projects';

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
