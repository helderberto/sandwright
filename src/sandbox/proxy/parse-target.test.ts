import { parseAbsoluteUrl, parseAuthority } from './parse-target.ts';

describe('parseAuthority', () => {
  it('reads a host and port', () => {
    expect(parseAuthority('Api.Example.com:443')).toEqual({ host: 'api.example.com', port: 443 });
    expect(parseAuthority('[::1]:8080')).toEqual({ host: '::1', port: 8080 });
    expect(parseAuthority('203.0.113.5:22')).toEqual({ host: '203.0.113.5', port: 22 });
  });

  it.each([
    undefined,
    '',
    'example.com',
    'example.com:0',
    'example.com:99999',
    'user@example.com:443',
    'example.com:443/path',
    'exa mple.com:443',
    'example.com\r\nHost: x:443',
    'exa\\mple.com:443',
    '-bad.com:443',
  ])('refuses %j', (authority) => {
    expect(parseAuthority(authority)).toBeNull();
  });
});

describe('parseAbsoluteUrl', () => {
  it('reads an absolute http URL whose Host header agrees', () => {
    expect(parseAbsoluteUrl({ url: 'http://a.com/x?y=1', hostHeader: 'a.com' })).toEqual({
      host: 'a.com',
      port: 80,
      path: '/x?y=1',
    });
    expect(parseAbsoluteUrl({ url: 'http://a.com:8080/', hostHeader: 'a.com:8080' })?.port).toBe(
      8080,
    );
  });

  it.each([
    ['an origin-form path', '/x', 'a.com'],
    ['https', 'https://a.com/', 'a.com'],
    ['userinfo', 'http://u:p@a.com/', 'a.com'],
    ['a Host header for another host', 'http://a.com/', 'evil.com'],
    ['a Host header with another port', 'http://a.com/', 'a.com:81'],
    ['no Host header', 'http://a.com/', undefined],
    ['a space', 'http://a.com/ x', 'a.com'],
    ['a backslash', 'http://evil.com\\@a.com/', 'a.com'],
  ])('refuses %s', (_name, url, hostHeader) => {
    expect(parseAbsoluteUrl({ url, hostHeader })).toBeNull();
  });
});
