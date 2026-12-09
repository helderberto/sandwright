import { triageJson } from './triage-json.ts';

const result = {
  issue: { number: 7, title: 'Add search', body: 'A long body', author: 'me', answers: [] },
  decision: { verdict: 'agent-ready' as const, reason: 'Clear scope', priority: 'high' as const },
  action: { label: 'agent-ready', comment: null },
};

describe('triageJson', () => {
  it('prints each decision and what it does on GitHub, without the issue body', () => {
    expect(JSON.parse(triageJson({ results: [result], dryRun: true }))).toEqual({
      dryRun: true,
      results: [
        {
          issue: { number: 7, title: 'Add search', author: 'me' },
          decision: { verdict: 'agent-ready', reason: 'Clear scope', priority: 'high' },
          action: { label: 'agent-ready', comment: null },
        },
      ],
    });
  });

  it('prints an empty list when nothing waits for triage', () => {
    expect(JSON.parse(triageJson({ results: [], dryRun: false }))).toEqual({
      dryRun: false,
      results: [],
    });
  });
});
