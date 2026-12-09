import { writeFileSync } from 'node:fs';
import { join } from 'node:path';
import {
  BRIDGE_FILE,
  BRIDGE_SCRIPT,
  startProxy,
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
}: {
  dirs: { readonly net: string; readonly bin: string };
  onHost?: (event: HostEvent) => void;
}) => {
  writeFileSync(join(dirs.bin, BRIDGE_FILE), BRIDGE_SCRIPT);
  const proxies = new Map<string, Promise<{ socket: string; proxy: Proxy }>>();
  const reached = new Set<string>();
  const blocked = new Set<string>();
  const record = (event: HostEvent) => {
    (event.blocked ? blocked : reached).add(event.host);
    onHost?.(event);
  };
  return {
    // The socket of the proxy that enforces this network, started on first use.
    socketFor: async (network: Locked): Promise<string> => {
      const key = JSON.stringify(network);
      const started =
        proxies.get(key) ??
        (async () => {
          const socket = join(dirs.net, `proxy-${proxies.size}.sock`);
          const proxy = await startProxy({
            policy: { allow: network.allow, mode: network.mode },
            listen: { socket },
            onHost: record,
          });
          return { socket, proxy };
        })();
      proxies.set(key, started);
      return (await started).socket;
    },
    report: () => ({ reached: [...reached], blocked: [...blocked] }),
    close: () => {
      proxies.forEach((started) => {
        void started.then(
          ({ proxy }) => proxy.close(),
          () => {},
        );
      });
    },
  };
};
