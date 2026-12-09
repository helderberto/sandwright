import type { Exec } from '#/exec';
import { fakeExec } from '#/test-support';
import { closeStuckPull } from './close-stuck-pull.ts';

describe('closeStuckPull', () => {
  it('closes the pull request with a comment, and keeps its branch', async () => {
    const gh = vi.fn<Exec>(async () => '');

    await closeStuckPull({ gh, number: 21, reason: 'conflicts in src/a.ts' });

    const [args] = gh.mock.calls[0] ?? [];
    expect(args?.slice(0, 3)).toEqual(['pr', 'close', '21']);
    expect(args).not.toContain('--delete-branch');
    expect(args?.at(-1)).toContain('conflicts in src/a.ts');
  });

  it('fails when GitHub refuses', async () => {
    await expect(closeStuckPull({ gh: fakeExec({}), number: 21, reason: 'x' })).rejects.toThrow();
  });
});
