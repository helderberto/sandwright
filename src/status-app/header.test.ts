import { makeRun, triaged } from '#/test-support';

import { headerText } from './header.ts';

describe('headerText', () => {
  it('counts agents running against the cap, and what needs you', () => {
    const runs = triaged([
      makeRun({ id: 'a', status: 'running', finishedAt: null }),
      makeRun({ id: 'b', status: 'failed', repo: '/code/api' }),
      makeRun({ id: 'c', status: 'failed', repo: '/code/web' }),
    ]);

    expect(headerText({ runs, maxAgents: 4 })).toBe(
      'sandwright status · 1/4 agents running · 2 need you',
    );
  });

  it('leaves out the cap when none is set, and what needs you when nothing does', () => {
    expect(headerText({ runs: [], maxAgents: null })).toBe('sandwright status · 0 agents running');
  });
});
