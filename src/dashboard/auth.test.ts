import { generateToken, tokensMatch } from './auth.ts';

const token = 'tok-123_abc';

describe('generateToken', () => {
  it('makes a fresh URL-safe token each time', () => {
    const first = generateToken();

    expect(first).toMatch(/^[A-Za-z0-9_-]{32}$/);
    expect(generateToken()).not.toBe(first);
  });
});

describe('tokensMatch', () => {
  it('matches only the same token', () => {
    expect(tokensMatch({ given: token, expected: token })).toBe(true);
    expect(tokensMatch({ given: 'tok-123_abd', expected: token })).toBe(false);
    expect(tokensMatch({ given: 'short', expected: token })).toBe(false);
    expect(tokensMatch({ given: '', expected: token })).toBe(false);
  });
});
