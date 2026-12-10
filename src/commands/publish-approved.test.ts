import { DEFAULT_SETTINGS } from '#/shared';
import { DEFAULT_LABEL_NAMES } from '#/labels';
import { runRecord } from '#/test-support';
import { publishApproved } from './publish-approved.ts';

const branch = 'sandwright/42-sort-20261205-0930';
const notPassed = runRecord({
  id: 'sandwright-42-sort-20261205-0930',
  branch,
  brief: '',
  issue: { number: 42, title: 'Sort' },
  status: 'incomplete',
  error: 'Review not passed',
  commits: 2,
  reviews: [
    {
      round: 1,
      at: '2026-12-05T09:55:00.000Z',
      verdict: 'changes',
      findings: [{ file: 'src/sort.ts', line: 3, problem: 'Unstable sort' }],
    },
  ],
});
const url = 'https://github.com/me/app/pull/9';

const tools = () => ({
  gh: vi.fn(async (args: readonly string[]) => (args[1] === 'create' ? `${url}\n` : '')),
  git: vi.fn(async (args: readonly string[]) => (args[0] === 'log' ? 'fix: sort\n' : '')),
});

describe('publishApproved', () => {
  it('opens the pull request with its review rounds, and merges nothing', async () => {
    const fakes = tools();

    const pr = await publishApproved(notPassed, {
      ...fakes,
      secrets: [],
      labels: DEFAULT_LABEL_NAMES,
      settings: DEFAULT_SETTINGS,
    });

    expect(pr).toBe(url);
    const create = fakes.gh.mock.calls.find(([args]) => args[1] === 'create');
    expect(create?.[0].at(-1)).toContain('Round 1: changes');
    expect(fakes.gh.mock.calls.map(([args]) => args[1])).not.toContain('merge');
  });

  it('throws when there are no commits to publish', async () => {
    await expect(
      publishApproved(
        { ...notPassed, commits: 0 },
        { ...tools(), secrets: [], labels: DEFAULT_LABEL_NAMES, settings: DEFAULT_SETTINGS },
      ),
    ).rejects.toThrow('No commits to publish');
  });

  it('throws when the pull request fails to open', async () => {
    const fakes = {
      ...tools(),
      gh: vi.fn(async () => {
        throw new Error('gh: not logged in');
      }),
    };

    await expect(
      publishApproved(notPassed, {
        ...fakes,
        secrets: [],
        labels: DEFAULT_LABEL_NAMES,
        settings: DEFAULT_SETTINGS,
      }),
    ).rejects.toThrow('gh: not logged in');
  });
});
