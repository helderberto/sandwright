import type { IncomingHttpHeaders } from 'node:http';
import type { RemoteConfig } from '#/shared';
import { clientOf } from './client-address.ts';

type Row = readonly [
  string,
  RemoteConfig['provider'] | undefined,
  IncomingHttpHeaders,
  string | null,
];

describe('clientOf', () => {
  it('reads the client address Cloudflare vouches for, once the identity is verified', () => {
    expect(
      clientOf({
        provider: 'cloudflare-access',
        headers: { 'cf-connecting-ip': '203.0.113.7' },
        login: 'you@example.com',
      }),
    ).toBe('203.0.113.7');
  });

  it('reads an IPv6 client address', () => {
    expect(
      clientOf({
        provider: 'cloudflare-access',
        headers: { 'cf-connecting-ip': '2001:db8::1' },
        login: 'you@example.com',
      }),
    ).toBe('2001:db8::1');
  });

  it('gives the Tailscale login as the node identity once it is verified', () => {
    expect(clientOf({ provider: 'tailscale-serve', headers: {}, login: 'you@example.com' })).toBe(
      'you@example.com',
    );
  });

  it.each<Row>([
    ['no verified identity', 'cloudflare-access', { 'cf-connecting-ip': '203.0.113.7' }, null],
    ['no provider', undefined, { 'cf-connecting-ip': '203.0.113.7' }, 'you@example.com'],
    [
      'the header of the other provider',
      'tailscale-serve',
      { 'cf-connecting-ip': '203.0.113.7' },
      null,
    ],
    ['no header', 'cloudflare-access', {}, 'you@example.com'],
    [
      'a value that is no address',
      'cloudflare-access',
      { 'cf-connecting-ip': 'evil\nline' },
      'you@example.com',
    ],
    [
      'a hostname',
      'cloudflare-access',
      { 'cf-connecting-ip': 'evil.example.net' },
      'you@example.com',
    ],
    ['a zone id', 'cloudflare-access', { 'cf-connecting-ip': 'fe80::1%eth0' }, 'you@example.com'],
    [
      'a list of values',
      'cloudflare-access',
      { 'cf-connecting-ip': ['1.1.1.1', '2.2.2.2'] },
      'you@example.com',
    ],
    ['an identity with control characters', 'tailscale-serve', {}, 'you\n@example.com'],
    ['an identity that is too long', 'tailscale-serve', {}, `${'a'.repeat(200)}@example.com`],
  ])('gives nothing for %s', (_, provider, headers, login) => {
    expect(clientOf({ provider, headers, login })).toBeUndefined();
  });
});
