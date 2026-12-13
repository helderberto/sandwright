import { makeRun } from '#/test-support';

import { openBranches } from './open-branches';

const PR = 'https://github.com/o/r/pull/9';
const ISSUE = 'https://github.com/o/r/issues/12';

describe('openBranches', () => {
  it('lists each branch with finished commits once, by its latest run', () => {
    const runs = [
      makeRun({
        id: 'old',
        status: 'failed',
        branch: 'a',
        commits: 1,
        queuedAt: '2026-01-01T00:00:00Z',
      }),
      makeRun({
        id: 'new',
        status: 'done',
        branch: 'a',
        commits: 2,
        queuedAt: '2026-01-02T00:00:00Z',
      }),
    ];

    expect(openBranches(runs).map(({ branch, run }) => [branch, run.id])).toEqual([['a', 'new']]);
  });

  it('skips running, empty and resolved runs', () => {
    const runs = [
      makeRun({ status: 'running', branch: 'live', commits: 1 }),
      makeRun({ status: 'done', branch: 'empty', commits: 0 }),
      makeRun({
        status: 'done',
        branch: 'resolved',
        commits: 1,
        resolvedAt: '2026-01-01T00:00:00Z',
      }),
    ];

    expect(openBranches(runs)).toEqual([]);
  });

  it('drops a branch whose pull request merged by any route, and says when one closed', () => {
    const merged = makeRun({ branch: 'm', commits: 1, status: 'done', prUrl: PR });
    const closed = makeRun({ branch: 'c', commits: 1, status: 'done', prUrl: `${PR}0` });

    const found = openBranches([merged, closed], { [PR]: 'merged', [`${PR}0`]: 'closed' });

    expect(found.map(({ branch, state, next }) => [branch, state, next])).toEqual([
      ['c', 'pr-closed', 'Discard it, or reopen PR #90'],
    ]);
  });

  it("calls a branch replaced when a later run's pull request for its issue merged", () => {
    const issue = { number: 16, title: 'Write tools' };
    const old = makeRun({
      id: 'old',
      branch: 'old',
      commits: 1,
      status: 'done',
      issue,
      queuedAt: '2026-01-01T00:00:00Z',
    });
    const later = makeRun({
      id: 'new',
      branch: 'new',
      commits: 1,
      status: 'done',
      issue,
      prUrl: PR,
      queuedAt: '2026-01-02T00:00:00Z',
    });

    expect(openBranches([old, later], { [PR]: 'merged' })).toMatchObject([
      { branch: 'old', state: 'replaced', next: 'Discard it: PR #9 landed the work' },
    ]);
  });

  it('puts what needs you first and what is spent last', () => {
    const runs = [
      makeRun({
        branch: 'spent',
        commits: 1,
        status: 'done',
        triage: {
          attention: false,
          needsYou: null,
          earlier: [],
          supersededBy: { runId: 'x', url: PR },
        },
        queuedAt: '2026-01-03T00:00:00Z',
      }),
      makeRun({ branch: 'kept', commits: 1, status: 'done', queuedAt: '2026-01-02T00:00:00Z' }),
      makeRun({ branch: 'asks', commits: 1, status: 'blocked', queuedAt: '2026-01-01T00:00:00Z' }),
    ];

    expect(openBranches(runs).map(({ branch }) => branch)).toEqual(['asks', 'kept', 'spent']);
  });

  it.each([
    [
      'replaced',
      {
        status: 'blocked',
        triage: {
          attention: false,
          needsYou: null,
          earlier: [],
          supersededBy: { runId: 'b', url: PR },
        },
      },
      'Discard it: PR #9 landed the work',
      { label: 'PR #9', href: PR },
    ],
    [
      'replaced',
      {
        status: 'failed',
        issue: { number: 12, title: 'Sort' },
        issueUrl: ISSUE,
        triage: {
          attention: false,
          needsYou: null,
          earlier: [],
          supersededBy: { runId: null, url: ISSUE },
        },
      },
      'Discard it: Issue #12 is closed',
      { label: 'Issue #12', href: ISSUE },
    ],
    [
      'pr-open',
      { status: 'done', prUrl: PR },
      'Review and merge PR #9',
      { label: 'PR #9', href: PR },
    ],
    ['needs-you', { status: 'blocked', error: 'Pick one.' }, 'Answer it, then continue', null],
    ['unpublished', { status: 'done', prUrl: null }, 'Open a PR for it, or discard it', null],
  ] as const)('says what to do with a %s branch', (state, patch, next, link) => {
    const [branch] = openBranches([makeRun({ branch: 'b', commits: 1, ...patch })]);

    expect(branch).toMatchObject({ state, next, link });
  });
});
