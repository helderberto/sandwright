import type { Exec } from '#/exec';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { fetchFollowUp, fetchFollowUps } from './fetch-follow-ups.ts';

const follow = {
  number: 12,
  title: 'Check',
  url: 'u',
  body: '## Criteria only a person can check\n\n- [ ] a\n\nBuilt by sandwright.',
  comments: [],
};
const other = { ...follow, number: 13, body: 'Check the login' };

describe('fetchFollowUps', () => {
  it('lists open issues under the human label, keeping the follow-ups', async () => {
    const gh = vi.fn<Exec>(async () => JSON.stringify([follow, other]));

    const found = await fetchFollowUps({ gh, labels: { ...DEFAULT_LABEL_NAMES, human: 'person' } });

    expect(found.map(({ number }) => number)).toEqual([12]);
    const args = gh.mock.calls[0]?.[0] ?? [];
    expect(args[args.indexOf('--label') + 1]).toBe('person');
  });
});

describe('fetchFollowUp', () => {
  it('reads one issue, or null when it is no follow-up', async () => {
    const gh = vi.fn<Exec>(async () => JSON.stringify(other));

    expect(await fetchFollowUp({ gh, issue: 'u' })).toBeNull();
  });
});
