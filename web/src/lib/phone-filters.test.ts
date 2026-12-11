import { makeRun } from '#/test-support';

import { phoneFilters } from './phone-filters';

const A = makeRun({ id: 'a', repo: '/w/sandwright', status: 'done' });
const B = makeRun({ id: 'b', repo: '/w/corpore', status: 'failed' });

describe('phoneFilters', () => {
  it('offers each project and each status, by name', () => {
    const filters = phoneFilters({ runs: [A, B], repo: null, status: null });

    expect(filters.projects).toEqual([
      { value: '/w/sandwright', label: 'sandwright' },
      { value: '/w/corpore', label: 'corpore' },
    ]);
    expect(filters.statuses).toEqual([
      { value: 'done', label: 'Done' },
      { value: 'failed', label: 'Failed' },
    ]);
  });

  it('keeps the runs of the chosen project and status', () => {
    const filters = phoneFilters({ runs: [A, B], repo: '/w/corpore', status: 'done' });

    expect(filters.runs.map((run) => run.id)).toEqual(['b']);
    expect(filters.runs.filter(filters.byStatus)).toEqual([]);
  });
});
