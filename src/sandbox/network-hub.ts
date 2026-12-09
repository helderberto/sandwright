import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  BRIDGE_FILE,
  BRIDGE_SCRIPT,
  startProxy,
  type Endpoint,
  type HostEvent,
  type Proxy,
} from './proxy/index.ts';
import type { Network } from './types.ts';

type Locked = Exclude<Network, { mode: 'open' }>;

// One proxy per distinct policy a box's commands run under, each on its own socket in the net folder.
// The hub also keeps the hosts they saw, for the run's report.
export const openHub = ({
  dirs,
  onHost,
  loopback = false,
}: {
  dirs: { readonly net: string; readonly bin: string };
  onHost?: (event: HostEvent) => void;
  // Listens on a host loopback port, for a sandbox that can't bind a socket in. No bridge then.
  loopback?: boolean;
}) => {
  if (!loopback) {
    writeFileSync(join(dirs.bin, BRIDGE_FILE), BRIDGE_SCRIPT);
  }
  const proxies = new Map<string, Promise<Proxy>>();
  const reached = new Set<string>();
  const blocked = new Set<string>();
  const record = (event: HostEvent) => {
    (event.blocked ? blocked : reached).add(event.host);
    onHost?.(event);
  };
  return {
    // The endpoint of the proxy that enforces this network, started on first use.
    endpointFor: async (network: Locked): Promise<Endpoint> => {
      const key = JSON.stringify(network);
      const started =
        proxies.get(key) ??
        startProxy({
          policy: { allow: network.allow, mode: network.mode },
          listen: loopback
            ? { loopback: true }
            : { socket: join(dirs.net, `proxy-${proxies.size}.sock`) },
          onHost: record,
        });
      proxies.set(key, started);
      return (await started).endpoint;
    },
    report: () => ({ reached: [...reached], blocked: [...blocked] }),
    close: () => {
      proxies.forEach((started) => {
        void started.then(
          (proxy) => proxy.close(),
          () => {},
        );
      });
    },
  };
};
