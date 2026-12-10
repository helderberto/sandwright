import { DEFAULT_LABEL_NAMES } from '#/labels';
import { fetchQueue } from './github-issues.ts';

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
