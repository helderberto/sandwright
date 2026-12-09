import type { IncomingMessage } from 'node:http';
import type { Duplex } from 'node:stream';
import type { Socket } from 'node:net';
import { mayReach } from './decide.ts';
import { dial, ForbiddenAddressError, type Refuse } from './dial.ts';
import { parseAuthority } from './parse-target.ts';
import { blockedMessage, refuseSocket } from './respond.ts';
import type { HostEvent, Policy } from './types.ts';

export interface Handling {
  readonly policy: Policy;
  readonly onHost: (event: HostEvent) => void;
  readonly refuse?: Refuse;
}

// A CONNECT: a tunnel to an allowed host, kept as opaque bytes. Anything else is refused at once.
export const handleConnect = async ({
  handling,
  req,
  client,
  head,
}: {
  handling: Handling;
  req: IncomingMessage;
  client: Duplex;
  head: Buffer;
}) => {
  const socket = client as Socket;
  socket.on('error', () => socket.destroy());
  const target = parseAuthority(req.url);
  if (target === null) {
    refuseSocket({ socket, status: 400, message: 'CONNECT needs a host and port' });
    return;
  }
  if (!mayReach({ policy: handling.policy, host: target.host })) {
    handling.onHost({ host: target.host, blocked: true });
    refuseSocket({ socket, status: 403, message: blockedMessage(target.host) });
    return;
  }
  try {
    const upstream = await dial({ target, refuse: handling.refuse });
    handling.onHost({ host: target.host, blocked: false });
    upstream.on('error', () => socket.destroy());
    socket.on('close', () => upstream.destroy());
    upstream.on('close', () => socket.destroy());
    socket.write('HTTP/1.1 200 Connection Established\r\n\r\n');
    upstream.write(head);
    socket.pipe(upstream);
    upstream.pipe(socket);
  } catch (error) {
    refuseSocket({
      socket,
      status: error instanceof ForbiddenAddressError ? 403 : 502,
      message: error instanceof Error ? error.message : 'could not connect',
    });
  }
};
