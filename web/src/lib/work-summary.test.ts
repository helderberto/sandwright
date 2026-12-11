import { makeRun } from '#/test-support';

import { workSummary } from './work-summary';

describe('workSummary', () => {
  it('counts commits, files and lines', () => {
    const run = makeRun({
      commits: 11,
      diff: {
        files: [
          { path: 'a.ts', added: 3, removed: 1 },
          { path: 'b.ts', added: 2, removed: 0 },
        ],
        added: 5,
        removed: 1,
        compareUrl: null,
      },
    });

    expect(workSummary(run)).toBe('11 commits · 2 files · +5 −1 · not pushed');
  });

  it('says one commit in the singular, and nothing about files it has not counted', () => {
    expect(workSummary(makeRun({ commits: 1, diff: null }))).toBe('1 commit');
  });

  it('says nothing for a run with no work', () => {
    expect(workSummary(makeRun({ commits: 0, diff: null }))).toBeNull();
  });
});
