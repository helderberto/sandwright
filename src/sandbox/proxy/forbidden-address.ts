import { BlockList, isIP } from 'node:net';

const RANGES: readonly (readonly [string, number, 'ipv4' | 'ipv6'])[] = [
  ['0.0.0.0', 8, 'ipv4'],
  ['10.0.0.0', 8, 'ipv4'],
  ['100.64.0.0', 10, 'ipv4'],
  ['127.0.0.0', 8, 'ipv4'],
  ['169.254.0.0', 16, 'ipv4'],
  ['172.16.0.0', 12, 'ipv4'],
  ['192.0.0.0', 24, 'ipv4'],
  ['192.168.0.0', 16, 'ipv4'],
  ['198.18.0.0', 15, 'ipv4'],
  ['224.0.0.0', 3, 'ipv4'],
  ['::', 128, 'ipv6'],
  ['::1', 128, 'ipv6'],
  ['fc00::', 7, 'ipv6'],
  ['fe80::', 10, 'ipv6'],
  ['ff00::', 8, 'ipv6'],
  // NAT64 and 6to4 carry an IPv4 address inside, so a private one hides there.
  ['64:ff9b::', 96, 'ipv6'],
  ['2002::', 16, 'ipv6'],
];

const blocked = new BlockList();
RANGES.forEach(([address, prefix, family]) => blocked.addSubnet(address, prefix, family));

const MAPPED = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i;

// An address the proxy never dials: host loopback, private, link-local, multicast and the unspecified.
// A name that resolves to one is a DNS rebinding attempt.
export const isForbiddenAddress = (address: string): boolean => {
  const mapped = MAPPED.exec(address)?.[1];
  if (mapped !== undefined) {
    return isForbiddenAddress(mapped);
  }
  const family = isIP(address);
  if (family === 0) {
    return true;
  }
  return blocked.check(address, family === 4 ? 'ipv4' : 'ipv6');
};
