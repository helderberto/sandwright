import { isGreenDraft, type RawPull } from './green-draft.ts';

const pull = (overrides: Partial<RawPull> = {}): RawPull => ({
  url: 'https://github.com/me/app/pull/1',
  state: 'OPEN',
  isDraft: true,
  mergeable: 'MERGEABLE',
  statusCheckRollup: [
    { __typename: 'CheckRun', status: 'COMPLETED', conclusion: 'SUCCESS' },
    { __typename: 'StatusContext', state: 'SUCCESS' },
  ],
  ...overrides,
});

describe('isGreenDraft', () => {
  it('holds for an open draft with passing checks and no conflicts', () => {
    expect(isGreenDraft(pull())).toBe(true);
  });

  it('accepts skipped and neutral checks as passing', () => {
    const statusCheckRollup = [
      { __typename: 'CheckRun', status: 'COMPLETED', conclusion: 'SKIPPED' },
      { __typename: 'CheckRun', status: 'COMPLETED', conclusion: 'NEUTRAL' },
    ];

    expect(isGreenDraft(pull({ statusCheckRollup }))).toBe(true);
  });

  it.each([
    ['ready for review', { isDraft: false }],
    ['merged', { state: 'MERGED' }],
    ['closed', { state: 'CLOSED' }],
    ['conflicting', { mergeable: 'CONFLICTING' }],
    ['of unknown mergeability, never green before', { mergeable: 'UNKNOWN' }],
    ['without any check', { statusCheckRollup: [] }],
    ['without a rollup', { statusCheckRollup: undefined }],
    [
      'red',
      {
        statusCheckRollup: [{ __typename: 'CheckRun', status: 'COMPLETED', conclusion: 'FAILURE' }],
      },
    ],
    [
      'pending',
      { statusCheckRollup: [{ __typename: 'CheckRun', status: 'IN_PROGRESS', conclusion: '' }] },
    ],
    [
      'red on a commit status',
      { statusCheckRollup: [{ __typename: 'StatusContext', state: 'FAILURE' }] },
    ],
    [
      'pending on a commit status',
      { statusCheckRollup: [{ __typename: 'StatusContext', state: 'PENDING' }] },
    ],
  ] as const)('does not hold for a pull request that is %s', (_name, overrides) => {
    expect(isGreenDraft(pull(overrides))).toBe(false);
  });
});

describe('isGreenDraft with a previous answer', () => {
  const url = 'https://github.com/me/app/pull/1';

  it('keeps a draft green while GitHub still has not worked out its mergeability', () => {
    expect(isGreenDraft(pull({ mergeable: 'UNKNOWN' }), [url])).toBe(true);
  });

  it('drops a draft whose checks went red, whatever it was before', () => {
    const statusCheckRollup = [
      { __typename: 'CheckRun', status: 'COMPLETED', conclusion: 'FAILURE' },
    ];

    expect(isGreenDraft(pull({ mergeable: 'UNKNOWN', statusCheckRollup }), [url])).toBe(false);
  });

  it('drops a draft that now conflicts', () => {
    expect(isGreenDraft(pull({ mergeable: 'CONFLICTING' }), [url])).toBe(false);
  });
});
