import { DEFAULT_LABEL_NAMES } from '#/labels';
import { fetchIssues, fetchQueue } from './github-issues.ts';

const raw = (overrides: Record<string, unknown>) => ({
  number: 1,
  title: 'Title',
  body: 'Body',
  url: 'https://github.com/me/app/issues/1',
  labels: [{ name: 'ai' }],
  blockedBy: { nodes: [] },
  parent: null,
  ...overrides,
});

describe('fetchQueue with mapped label names', () => {
  const labels = {
    ...DEFAULT_LABEL_NAMES,
    ready: 'ai',
    waiting: 'ai-paused',
    priorityHigh: 'urgent',
    priorityLow: 'someday',
    area: 'scope/',
    refactor: 'cleanup',
  };

  it('reads ready, waiting, priority, area and refactor from the mapping', async () => {
    const gh = vi.fn(async () =>
      JSON.stringify([
        raw({ number: 1, labels: [{ name: 'ai' }, { name: 'someday' }] }),
        raw({
          number: 2,
          labels: [{ name: 'ai' }, { name: 'urgent' }, { name: 'scope/web' }, { name: 'cleanup' }],
        }),
        raw({ number: 3, labels: [{ name: 'ai' }, { name: 'ai-paused' }] }),
        raw({ number: 4, labels: [{ name: 'agent-ready' }] }),
      ]),
    );

    const { ready } = await fetchQueue({ gh, labels });

    expect(ready.map(({ number, priority }) => [number, priority])).toEqual([
      [2, 'high'],
      [1, 'low'],
    ]);
    expect(ready[0]).toMatchObject({ areas: ['web'], refactor: true });
  });
});

describe('fetchIssues with plan labels', () => {
  const labels = { ...DEFAULT_LABEL_NAMES, plan: 'plan-first', planOk: 'plan-approved' };
  const read = async (names: readonly string[]) => {
    const gh = vi.fn(async () => JSON.stringify(raw({ labels: names.map((name) => ({ name })) })));
    return (await fetchIssues({ gh, numbers: [1], labels }))[0];
  };

  it('plans first an issue with the plan label', async () => {
    expect(await read(['plan-first'])).toMatchObject({ planning: true });
  });

  it('builds an issue whose plan the owner approved', async () => {
    expect((await read(['plan-first', 'plan-approved']))?.planning).toBeUndefined();
  });

  it('builds an issue without the plan label', async () => {
    expect((await read(['ai']))?.planning).toBeUndefined();
  });
});

describe('fetchIssues, label names', () => {
  it('keeps every label name, for the routes to match', async () => {
    const gh = vi.fn(async () =>
      JSON.stringify([raw({ labels: [{ name: 'agent-ready' }, { name: 'size:large' }] })]),
    );

    const [issue] = await fetchIssues({ gh, numbers: [], labels: DEFAULT_LABEL_NAMES });

    expect(issue?.labels).toEqual(['agent-ready', 'size:large']);
  });
});
