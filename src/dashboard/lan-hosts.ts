import type { NetworkInterfaceInfo } from 'node:os';
import { ALLOWED_HOSTNAMES } from './constants.ts';

type Interfaces = Readonly<Record<string, readonly NetworkInterfaceInfo[] | undefined>>;

// A phone finds a Mac by its Bonjour name, which is the host name under .local.
export const lanHostname = (hostname: string) => {
  const lower = hostname.toLowerCase();
  return lower.includes('.') ? lower : `${lower}.local`;
};

export const lanAddresses = (interfaces: Interfaces): readonly string[] =>
  Object.values(interfaces).flatMap((infos) =>
    (infos ?? [])
      .filter(({ family, internal }) => family === 'IPv4' && !internal)
      .map(({ address }) => address),
  );

export const lanHostnames = ({
  hostname,
  interfaces,
}: {
  hostname: string;
  interfaces: Interfaces;
}): readonly string[] => [...ALLOWED_HOSTNAMES, lanHostname(hostname), ...lanAddresses(interfaces)];

// Plain addresses: another device pairs before it gets in.
export const dashboardUrls = ({
  port,
  hostname,
  addresses,
}: {
  port: number;
  hostname: string;
  addresses: readonly string[];
}) => {
  const url = (host: string) => `http://${host}:${port}/`;
  return { local: url('localhost'), lan: [lanHostname(hostname), ...addresses].map(url) };
};
