import { parseBase } from './parse-base.ts';

describe('parseBase', () => {
  it('reads the branch and the commit a run started from', () => {
    expect(parseBase({ branch: 'main', sha: 'abc123', extra: 1 })).toEqual({
      branch: 'main',
      sha: 'abc123',
    });
  });

  it.each([null, 'main', { branch: 'main' }, { branch: 1, sha: 'a' }])(
    'is null for %j',
    (value) => {
      expect(parseBase(value)).toBeNull();
    },
  );
});
