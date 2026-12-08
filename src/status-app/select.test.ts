import { makeRun, triaged } from '#/test-support';

import { initialState, projectList, selectedRun, visibleRuns } from './select.ts';

const NOW = Date.parse('2026-01-10T12:00:00.000Z');

const done = makeRun({ id: 'done', status: 'done', queuedAt: '2026-01-10T09:00:00.000Z' });
const failed = makeRun({
  id: 'failed',
  status: 'failed',
  batchId: 'batch-2',
  repo: '/code/api',
  queuedAt: '2026-01-10T11:00:00.000Z',
});
const runs = triaged([done, failed]);
const snapshot = { runs, maxAgents: 4, now: NOW };

describe('initialState', () => {
  it('opens on Needs attention with the first run that needs you', () => {
    expect(initialState({ snapshot, width: 120 })).toMatchObject({
      tab: 'attention',
      runId: 'failed',
      project: null,
      focus: 'runs',
    });
  });

  it('opens on All when nothing needs you', () => {
    const calm = { ...snapshot, runs: triaged([done]) };

    expect(initialState({ snapshot: calm, width: 120 })).toMatchObject({
      tab: 'all',
      runId: 'done',
    });
  });

  it('opens with no run chosen when there are none', () => {
    expect(initialState({ snapshot: { ...snapshot, runs: [] }, width: 120 }).runId).toBeNull();
  });
});

describe('visibleRuns', () => {
  const all = { runs, project: null, tab: 'all', query: '' } as const;

  it('lists the newest batch first', () => {
    expect(visibleRuns(all).map(({ id }) => id)).toEqual(['failed', 'done']);
  });

  it('keeps to the chosen project', () => {
    expect(visibleRuns({ ...all, project: '/code/api' }).map(({ id }) => id)).toEqual(['failed']);
  });

  it('keeps to what the search matches', () => {
    expect(visibleRuns({ ...all, query: 'api' }).map(({ id }) => id)).toEqual(['failed']);
  });

  it('finds the selected run among them, or none', () => {
    expect(selectedRun({ ...all, runId: 'done' })?.id).toBe('done');
    expect(selectedRun({ ...all, tab: 'running', runId: 'done' })).toBeNull();
  });
});

describe('projectList', () => {
  it('starts with all projects, then the one that needs you', () => {
    expect(projectList({ runs, now: NOW })).toEqual([null, '/code/api', '/Users/me/code/my-app']);
  });
});
