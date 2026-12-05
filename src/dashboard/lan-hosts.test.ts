import type { NetworkInterfaceInfo } from 'node:os';
import { dashboardUrls, lanAddresses, lanHostname, lanHostnames } from './lan-hosts.ts';

const iface = (address: string, overrides: Partial<NetworkInterfaceInfo> = {}) =>
  ({
    address,
    netmask: '255.255.255.0',
    family: 'IPv4',
    mac: '00:00:00:00:00:00',
    internal: false,
    cidr: null,
    ...overrides,
  }) as NetworkInterfaceInfo;

const interfaces = {
  lo0: [iface('127.0.0.1', { internal: true })],
  en0: [iface('fe80::1', { family: 'IPv6' }), iface('192.168.1.20')],
  en1: undefined,
  bridge0: [iface('10.0.0.5')],
};

describe('lanHostname', () => {
  it('adds .local to a bare name, lowercased', () => {
    expect(lanHostname('My-Mac')).toBe('my-mac.local');
  });

  it('keeps a name that already has a domain', () => {
    expect(lanHostname('My-Mac.local')).toBe('my-mac.local');
  });
});

describe('lanAddresses', () => {
  it('lists the IPv4 addresses other machines can reach', () => {
    expect(lanAddresses(interfaces)).toEqual(['192.168.1.20', '10.0.0.5']);
  });
});

describe('lanHostnames', () => {
  it('allows loopback, the machine name and each LAN address', () => {
    expect(lanHostnames({ hostname: 'My-Mac', interfaces })).toEqual([
      'localhost',
      '127.0.0.1',
      'my-mac.local',
      '192.168.1.20',
      '10.0.0.5',
    ]);
  });
});

describe('dashboardUrls', () => {
  it('gives a link for this machine and one per LAN name, each with the token', () => {
    expect(
      dashboardUrls({ port: 4477, token: 'abc', hostname: 'my-mac', addresses: ['192.168.1.20'] }),
    ).toEqual({
      local: 'http://localhost:4477/?token=abc',
      lan: ['http://my-mac.local:4477/?token=abc', 'http://192.168.1.20:4477/?token=abc'],
    });
  });
});
