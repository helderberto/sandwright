import { readMergedChange } from './read-merged-change.ts';

const URL = 'https://github.com/me/app/pull/9';

describe('readMergedChange', () => {
  it('reads the title and the file names of the pull request', async () => {
    const gh = vi.fn(async () =>
      JSON.stringify({ title: 'Rename load', files: [{ path: 'a.ts' }, { path: 'b.ts' }] }),
    );

    await expect(readMergedChange({ gh, url: URL })).resolves.toEqual({
      pr: URL,
      title: 'Rename load',
      files: ['a.ts', 'b.ts'],
    });
    expect(gh).toHaveBeenCalledWith(['pr', 'view', URL, '--json', 'title,files']);
  });
});
