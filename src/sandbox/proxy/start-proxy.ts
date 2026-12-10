import { createServer } from 'node:http';
import type { AddressInfo } from 'node:net';
import type { Refuse } from './dial.ts';
import { handleConnect, type Handling } from './handle-connect.ts';
import { handleRequest } from './handle-request.ts';
import type { HostEvent, Listen, Policy, Proxy } from './types.ts';

// A request line and headers beyond this are refused with 431.
const MAX_HEADER_BYTES = 16 * 1024;
const MAX_CONNECTIONS = 256;
const HEADERS_TIMEOUT_MS = 15_000;

// A forward proxy for one run: CONNECT tunnels and plain HTTP, to the hosts its policy allows.
// It listens on a unix socket, or on a loopback port when the sandbox can't bind a socket in.
export const startProxy = async ({
  policy,
  listen,
  onHost,
  refuse,
}: {
  policy: Policy;
  listen: Listen;
  onHost: (event: HostEvent) => void;
  // Replaces the address check. Only tests set it, to reach a local origin.
  refuse?: Refuse;
}): Promise<Proxy> => {
  const handling: Handling = { policy, onHost, refuse };
  const server = createServer({ maxHeaderSize: MAX_HEADER_BYTES }, (req, res) => {
    void handleRequest({ handling, req, res });
  });
  server.maxConnections = MAX_CONNECTIONS;
  server.headersTimeout = HEADERS_TIMEOUT_MS;
  server.on('connect', (req, client, head) => {
    void handleConnect({ handling, req, client, head });
  });
  server.on('clientError', (_error, socket) => {
    socket.end('HTTP/1.1 400 Bad Request\r\nConnection: close\r\n\r\n');
  });
  await new Promise<void>((resolve, reject) => {
    server.once('error', reject);
    const done = () => resolve();
    if ('socket' in listen) {
      server.listen(listen.socket, done);
    } else {
      server.listen(0, '127.0.0.1', done);
    }
  });
  return {
    endpoint: 'socket' in listen ? listen : { port: (server.address() as AddressInfo).port },
    close: () => {
      server.close();
      server.closeAllConnections();
    },
  };
};
