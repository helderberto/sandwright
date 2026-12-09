import { isMadeBySandwright, prefixOf, prefixesOf } from './branch-prefixes.ts';

describe('prefixOf', () => {
  it('is the prefix a record was made under', () => {
    expect(prefixOf({ branchPrefix: 'ai/' })).toBe('ai/');
  });

  it('is the default for a record from before the setting', () => {
    expect(prefixOf({})).toBe('sandwright/');
  });
});

describe('prefixesOf', () => {
  it('lists the current prefix, then each one an earlier run used, once', () => {
    expect(prefixesOf({ current: 'ai/', records: [{}, { branchPrefix: 'ai/' }, {}] })).toEqual([
      'ai/',
      'sandwright/',
    ]);
  });
});

describe('isMadeBySandwright', () => {
  const records = [{ branchPrefix: 'old/' }, {}];

  it('takes a branch under the current prefix', () => {
    expect(isMadeBySandwright({ branch: 'ai/x-1', current: 'ai/', records })).toBe(true);
  });

  it('takes a branch under a prefix an earlier run used', () => {
    expect(isMadeBySandwright({ branch: 'old/x-1', current: 'ai/', records })).toBe(true);
    expect(isMadeBySandwright({ branch: 'sandwright/x-1', current: 'ai/', records })).toBe(true);
  });

  it('refuses a person branch', () => {
    expect(isMadeBySandwright({ branch: 'feature/x', current: 'ai/', records })).toBe(false);
  });
});
