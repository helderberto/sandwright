import { GUEST_SOCKET_DIR } from './vm-constants.ts';
import type { Forward } from './vm-ssh-args.ts';

// Where a run's forwarded socket appears in the VM, named after the box and the run so no two meet.
export const guestSocket = ({
  boxId,
  runId,
  name,
}: {
  boxId: string;
  runId: string;
  name: string;
}): string => `${GUEST_SOCKET_DIR}/sw-${boxId}-${runId}-${name}.sock`;

export interface HostSocket {
  readonly port: number;
  readonly socket: string;
}

// The forwards a run needs and the guest paths the jail binds, from the host's own sockets.
export const forwardsOf = ({
  boxId,
  runId,
  proxy,
  hostSockets,
}: {
  boxId: string;
  runId: string;
  proxy: string | null;
  hostSockets: readonly HostSocket[];
}) => {
  const name = (part: string) => guestSocket({ boxId, runId, name: part });
  const proxyGuest = name('proxy');
  const hostGuests = hostSockets.map((host) => ({
    port: host.port,
    socket: name(`host-${host.port}`),
  }));
  return {
    proxy: proxy === null ? null : proxyGuest,
    hostSockets: hostGuests,
    forwards: [
      ...(proxy === null ? [] : [{ guest: proxyGuest, host: proxy }]),
      ...hostSockets.map((host, index) => ({
        guest: hostGuests[index]?.socket ?? '',
        host: host.socket,
      })),
    ] satisfies readonly Forward[],
  };
};
