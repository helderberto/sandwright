import { makeRun, triaged } from '#/test-support';

import { projectRows } from './projects-pane.ts';

describe('projectRows', () => {
  it('starts with all projects, then each with how many runs need you', () => {
    const runs = triaged([
      makeRun({ id: 'a', status: 'done', repo: '/code/web' }),
      makeRun({ id: 'b', status: 'failed', repo: '/code/api' }),
    ]);

    expect(projectRows({ runs, now: Date.parse('2026-01-10T12:00:00.000Z') })).toEqual([
      { repo: null, label: 'All projects', attention: 1 },
      { repo: '/code/api', label: 'api', attention: 1 },
      { repo: '/code/web', label: 'web', attention: 0 },
    ]);
  });
});
