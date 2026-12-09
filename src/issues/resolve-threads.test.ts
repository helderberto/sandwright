import type { Exec } from '#/exec';
import { resolveThreads } from './resolve-threads.ts';

const THREADS = JSON.stringify({
  data: {
    repository: {
      pullRequest: {
        reviewThreads: {
          nodes: [
            { id: 'T-1', comments: { nodes: [{ databaseId: 101 }] } },
            { id: 'T-2', comments: { nodes: [{ databaseId: 102 }] } },
            { id: 'T-3', comments: { nodes: [] } },
          ],
        },
      },
    },
  },
});

describe('resolveThreads', () => {
  it('resolves only the threads that start with a given comment', async () => {
    const gh = vi.fn<Exec>(async (args) =>
      args.some((arg) => arg.startsWith('query=query')) ? THREADS : '{}',
    );

    await resolveThreads({ gh, number: 9, commentIds: [102] });

    const mutations = gh.mock.calls.filter(([args]) => args.includes('id=T-2'));
    expect(gh).toHaveBeenCalledTimes(2);
    expect(mutations).toHaveLength(1);
    expect(mutations[0]?.[0].join(' ')).toContain('resolveReviewThread');
  });
});
