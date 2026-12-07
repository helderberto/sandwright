import { summarizeWork } from './summarize-work.ts';

describe('summarizeWork', () => {
  it('lists commits in order and totals files and lines', () => {
    const log = 'a1b2c3d feat: add the drawer\ne4f5a6b fix: fold long calls\n';
    const numstat = '10\t2\tweb/src/a.tsx\n3\t0\tweb/src/b.ts\n-\t-\tdocs/shot.png\n';

    expect(summarizeWork({ log, numstat })).toEqual({
      commits: [
        { sha: 'a1b2c3d', subject: 'feat: add the drawer' },
        { sha: 'e4f5a6b', subject: 'fix: fold long calls' },
      ],
      files: 3,
      added: 13,
      removed: 2,
    });
  });

  it('is empty before the first commit', () => {
    expect(summarizeWork({ log: '', numstat: '' })).toEqual({
      commits: [],
      files: 0,
      added: 0,
      removed: 0,
    });
  });
});
