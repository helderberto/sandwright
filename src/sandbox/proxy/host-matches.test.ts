import { hostMatches, isAllowed, normalizeHost } from './host-matches.ts';

describe('hostMatches', () => {
  it('matches an exact host, ignoring case and a trailing dot', () => {
    expect(hostMatches({ pattern: 'api.anthropic.com', host: 'API.Anthropic.com.' })).toBe(true);
  });

  it('refuses another host', () => {
    expect(hostMatches({ pattern: 'api.anthropic.com', host: 'evil.com' })).toBe(false);
    expect(hostMatches({ pattern: 'api.anthropic.com', host: 'x.api.anthropic.com' })).toBe(false);
  });

  it('matches subdomains of a wildcard at any depth', () => {
    expect(hostMatches({ pattern: '*.npmjs.org', host: 'registry.npmjs.org' })).toBe(true);
    expect(hostMatches({ pattern: '*.npmjs.org', host: 'a.b.npmjs.org' })).toBe(true);
  });

  it('refuses the bare domain and look-alikes of a wildcard', () => {
    expect(hostMatches({ pattern: '*.npmjs.org', host: 'npmjs.org' })).toBe(false);
    expect(hostMatches({ pattern: '*.npmjs.org', host: 'evilnpmjs.org' })).toBe(false);
    expect(hostMatches({ pattern: '*.npmjs.org', host: 'npmjs.org.evil.com' })).toBe(false);
  });

  it('matches an IP literal only exactly', () => {
    expect(hostMatches({ pattern: '203.0.113.5', host: '203.0.113.5' })).toBe(true);
    expect(hostMatches({ pattern: '*.0.113.5', host: '203.0.113.5' })).toBe(false);
  });
});

describe('isAllowed', () => {
  it('allows a host when any entry matches', () => {
    expect(isAllowed({ allow: ['a.com', '*.b.com'], host: 'x.b.com' })).toBe(true);
    expect(isAllowed({ allow: [], host: 'a.com' })).toBe(false);
  });
});

describe('normalizeHost', () => {
  it('drops the brackets of an IPv6 literal', () => {
    expect(normalizeHost('[::1]')).toBe('::1');
  });
});
