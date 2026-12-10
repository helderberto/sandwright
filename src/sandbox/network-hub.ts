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

// A host event with the mode of the policy that saw it.
export interface ObservedHost extends HostEvent {
  readonly mode: Network['mode'];
}

// One proxy per distinct policy a box's commands run under, each on its own socket in the net folder.
// The hub also keeps the hosts they saw, for the run's report.
export const openHub = ({
  dirs,
  onHost,
  loopback = false,
}: {
  dirs: { readonly net: string; readonly bin: string };
  onHost?: (event: ObservedHost) => void;
  // Listens on a host loopback port, for a sandbox that can't bind a socket in. No bridge then.
  loopback?: boolean;
}) => {
  if (!loopback) {
    writeFileSync(join(dirs.bin, BRIDGE_FILE), BRIDGE_SCRIPT);
  }
  const proxies = new Map<string, Promise<Proxy>>();
  const reached = new Set<string>();
  const blocked = new Set<string>();
  const record = (mode: Network['mode']) => (event: HostEvent) => {
    (event.blocked ? blocked : reached).add(event.host);
    onHost?.({ ...event, mode });
  };
  return {
    // The endpoint of the proxy that enforces this network, started on first use.
    endpointFor: async (network: Network): Promise<Endpoint> => {
      const key = JSON.stringify(network);
      const started =
        proxies.get(key) ??
        startProxy({
          policy: { allow: network.allow, mode: network.mode },
          listen: loopback
            ? { loopback: true }
            : { socket: join(dirs.net, `proxy-${proxies.size}.sock`) },
          onHost: record(network.mode),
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
