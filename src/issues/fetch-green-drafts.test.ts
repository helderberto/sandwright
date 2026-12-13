import { fetchGreenDrafts } from './fetch-green-drafts.ts';

const PASSING = [{ __typename: 'CheckRun', status: 'COMPLETED', conclusion: 'SUCCESS' }];
const DRAFT = {
  url: 'https://github.com/me/app/pull/4',
  state: 'OPEN',
  isDraft: true,
  mergeable: 'MERGEABLE',
  statusCheckRollup: PASSING,
};

describe('fetchGreenDrafts', () => {
  it('lists the open drafts with passing checks and no conflicts', async () => {
    const gh = vi.fn(async () =>
      JSON.stringify([
        DRAFT,
        { ...DRAFT, url: 'https://github.com/me/app/pull/5', mergeable: 'CONFLICTING' },
        { ...DRAFT, url: 'https://github.com/me/app/pull/6', isDraft: false },
      ]),
    );

    await expect(fetchGreenDrafts({ gh, previous: [] })).resolves.toEqual([DRAFT.url]);
    expect(gh).toHaveBeenCalledWith([
      'pr',
      'list',
      '--state',
      'open',
      '--draft',
      '--limit',
      '300',
      '--json',
      'url,state,isDraft,mergeable,statusCheckRollup',
    ]);
  });

  it('keeps a draft green when GitHub has not worked out its mergeability yet', async () => {
    const gh = vi.fn(async () => JSON.stringify([{ ...DRAFT, mergeable: 'UNKNOWN' }]));

    await expect(fetchGreenDrafts({ gh, previous: [DRAFT.url] })).resolves.toEqual([DRAFT.url]);
    await expect(fetchGreenDrafts({ gh, previous: [] })).resolves.toEqual([]);
  });
});
