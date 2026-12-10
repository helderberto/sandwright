import { fetchOpenPulls, fetchPull } from './open-pulls.ts';

const raw = (overrides: Record<string, unknown>) => ({
  number: 686,
  url: 'https://github.com/me/app/pull/686',
  headRefName: 'sandwright/670-sort-s1',
  state: 'OPEN',
  isDraft: false,
  isCrossRepository: false,
  closingIssuesReferences: [{ number: 670 }],
  ...overrides,
});

const adopted = {
  number: 686,
  url: 'https://github.com/me/app/pull/686',
  branch: 'sandwright/670-sort-s1',
  issues: [670],
};

describe('fetchOpenPulls', () => {
  it('finds an open pull request that closes an issue, from a sandwright/ branch', async () => {
    const gh = vi.fn(async () => JSON.stringify([raw({})]));

    await expect(
      fetchOpenPulls({ gh, adoptAny: false, prefixes: ['sandwright/'] }),
    ).resolves.toEqual([adopted]);
    expect(gh).toHaveBeenCalledWith([
      'pr',
      'list',
      '--state',
      'open',
      '--limit',
      '300',
      '--json',
      'number,url,headRefName,state,isDraft,isCrossRepository,closingIssuesReferences',
    ]);
  });

  it.each([
    ['a draft', { isDraft: true }],
    ['a closed one', { state: 'CLOSED' }],
    ['a merged one', { state: 'MERGED' }],
    ['one that closes no issue', { closingIssuesReferences: [] }],
    ['one from a fork', { isCrossRepository: true, headRefName: 'sandwright/x' }],
    ['one from a branch sandwright did not make', { headRefName: 'fix/sort' }],
  ])('ignores %s', async (_, overrides) => {
    const gh = vi.fn(async () => JSON.stringify([raw(overrides)]));

    await expect(
      fetchOpenPulls({ gh, adoptAny: false, prefixes: ['sandwright/'] }),
    ).resolves.toEqual([]);
  });

  it('finds pull requests under the new prefix and under one an earlier run used', async () => {
    const gh = vi.fn(async () =>
      JSON.stringify([
        raw({ headRefName: 'ai/670-sort-s1' }),
        raw({ number: 687, headRefName: 'sandwright/671-x-s1' }),
        raw({ number: 688, headRefName: 'bot/672-y-s1' }),
      ]),
    );

    const found = await fetchOpenPulls({ gh, adoptAny: false, prefixes: ['ai/', 'sandwright/'] });

    expect(found.map(({ number }) => number)).toEqual([686, 687]);
  });

  it('widens to any branch with --adopt-any', async () => {
    const gh = vi.fn(async () => JSON.stringify([raw({ headRefName: 'fix/sort' })]));

    await expect(
      fetchOpenPulls({ gh, adoptAny: true, prefixes: ['sandwright/'] }),
    ).resolves.toEqual([{ ...adopted, branch: 'fix/sort' }]);
  });
});

describe('fetchPull', () => {
  it('reads the pull request asked for, from any branch, even a draft', async () => {
    const gh = vi.fn(async () => JSON.stringify(raw({ headRefName: 'fix/sort', isDraft: true })));

    await expect(fetchPull({ gh, number: 686 })).resolves.toEqual({
      ...adopted,
      branch: 'fix/sort',
    });
    expect(gh).toHaveBeenCalledWith([
      'pr',
      'view',
      '686',
      '--json',
      'number,url,headRefName,state,isDraft,isCrossRepository,closingIssuesReferences',
    ]);
  });

  it('refuses a pull request that does not exist', async () => {
    const gh = vi.fn(async () => {
      throw new Error('gh pr view failed: no pull requests found');
    });

    await expect(fetchPull({ gh, number: 9 })).rejects.toThrow(
      "Can't adopt PR #9: gh pr view failed: no pull requests found",
    );
  });

  it.each([
    ['closed', { state: 'CLOSED' }, 'it is closed'],
    ['merged', { state: 'MERGED' }, 'it is merged'],
    ['from a fork', { isCrossRepository: true }, 'its branch is on a fork'],
    ['closing no issue', { closingIssuesReferences: [] }, 'it closes no issue'],
  ])('refuses a pull request %s, with the reason', async (_, overrides, reason) => {
    const gh = vi.fn(async () => JSON.stringify(raw(overrides)));

    await expect(fetchPull({ gh, number: 686 })).rejects.toThrow(`Can't adopt PR #686: ${reason}`);
  });
});
