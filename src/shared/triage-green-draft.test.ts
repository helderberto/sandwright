import { runRecord } from '#/test-support';
import { triageRuns } from './triage-runs.ts';

const prUrl = 'https://github.com/me/app/pull/9';
const runs = [runRecord({ id: 'a', status: 'incomplete', prUrl })];

describe('triageRuns, a green draft', () => {
  it('shows a run whose pull request is a green draft with a review of it', () => {
    const states = { pulls: { [prUrl]: 'open' }, closedIssues: [], greenDrafts: [prUrl] } as const;

    expect(triageRuns({ runs, states }).get('a')).toMatchObject({
      attention: true,
      needsYou: { action: 'Review', reason: 'Green draft: review it' },
    });
  });

  it('keeps its own reason for a pull request that is not a green draft', () => {
    const states = { pulls: { [prUrl]: 'open' }, closedIssues: [], greenDrafts: [] } as const;

    expect(triageRuns({ runs, states }).get('a')).toMatchObject({
      needsYou: { action: 'Continue', reason: 'Run incomplete' },
    });
  });
});
