import type { Exec } from '#/exec';
import { fetchChoreBranches } from './chore-pulls.ts';

describe('fetchChoreBranches', () => {
  it('lists the branches of the open pull requests with the chore label', async () => {
    const gh = vi.fn<Exec>(async () =>
      JSON.stringify([
        { headRefName: 'sandwright/deps-s1' },
        { headRefName: 'sandwright/docs-s2' },
      ]),
    );

    await expect(fetchChoreBranches({ gh, label: 'chore' })).resolves.toEqual([
      'sandwright/deps-s1',
      'sandwright/docs-s2',
    ]);
    expect(gh).toHaveBeenCalledWith([
      'pr',
      'list',
      '--state',
      'open',
      '--label',
      'chore',
      '--json',
      'headRefName',
      '--limit',
      '100',
    ]);
  });
});
