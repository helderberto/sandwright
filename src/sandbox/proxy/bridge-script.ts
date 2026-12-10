export const BRIDGE_FILE = 'net-bridge.cjs';

// Where the bridge listens inside the sandbox, on the sandbox's own loopback.
export const BRIDGE_PORT = 3128;

// A Node script that runs inside the sandbox: its loopback port forwards to the proxy's unix socket.
// Clients can't dial a unix socket, so HTTP_PROXY points them at this port. It writes a file once it listens.
export const BRIDGE_SCRIPT = `'use strict';
const net = require('node:net');
const fs = require('node:fs');
const [port, socket, ready] = process.argv.slice(2);
net
  .createServer((client) => {
    const upstream = net.connect(socket);
    client.pipe(upstream);
    upstream.pipe(client);
    client.on('error', () => upstream.destroy());
    upstream.on('error', () => client.destroy());
    // A peer that hangs up while the other still connects or flushes lets it finish first.
    const hangUp = (peer) => (peer.connecting || peer.writableLength > 0 ? peer.end() : peer.destroy());
    client.on('close', () => hangUp(upstream));
    upstream.on('close', () => hangUp(client));
  })
  .listen(Number(port), '127.0.0.1', () => fs.writeFileSync(ready, 'ok'));
`;
