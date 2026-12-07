import { COMMENT_MARKER } from './constants.ts';
import { fetchCandidates } from './fetch-candidates.ts';

const raw = (overrides: Record<string, unknown>) => ({
  number: 1,
  title: 'Sort the table',
  body: 'Body',
  labels: [],
  author: { login: 'owner' },
  comments: [],
  ...overrides,
});

describe('fetchCandidates', () => {
  it('picks open issues with no triage label, no Spec title and no unanswered triage comment', async () => {
    const gh = vi.fn(async () =>
      JSON.stringify([
        raw({ number: 9 }),
        raw({ number: 8, labels: [{ name: 'agent-ready' }] }),
        raw({ number: 7, labels: [{ name: 'hitl' }] }),
        raw({ number: 6, title: 'Spec: sortable tables' }),
        raw({ number: 5, comments: [{ body: `${COMMENT_MARKER}\nMissing: criteria` }] }),
        raw({
          number: 4,
          comments: [{ body: `${COMMENT_MARKER}\nMissing: criteria` }, { body: 'Added them' }],
        }),
        raw({ number: 3, labels: [{ name: 'bug' }] }),
      ]),
    );

    const issues = await fetchCandidates(gh);

    expect(issues.map(({ number }) => number)).toEqual([3, 4, 9]);
    expect(issues[0]).toEqual({
      number: 3,
      title: 'Sort the table',
      body: 'Body',
      author: 'owner',
    });
    expect(gh).toHaveBeenCalledWith([
      'issue',
      'list',
      '--state',
      'open',
      '--limit',
      '300',
      '--json',
      'number,title,body,labels,author,comments',
    ]);
  });
});
