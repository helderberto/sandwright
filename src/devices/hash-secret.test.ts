import { hashSecret, secretsMatch } from './hash-secret.ts';

describe('hashSecret', () => {
  it('hashes to hex, never the secret itself', () => {
    expect(hashSecret('abc')).toMatch(/^[0-9a-f]{64}$/);
    expect(hashSecret('abc')).not.toBe(hashSecret('abd'));
  });
});

describe('secretsMatch', () => {
  it('matches only the secret behind the hash', () => {
    expect(secretsMatch({ given: 'abc', hash: hashSecret('abc') })).toBe(true);
    expect(secretsMatch({ given: 'abd', hash: hashSecret('abc') })).toBe(false);
    expect(secretsMatch({ given: '', hash: hashSecret('') })).toBe(false);
    expect(secretsMatch({ given: 'abc', hash: 'short' })).toBe(false);
  });
});
