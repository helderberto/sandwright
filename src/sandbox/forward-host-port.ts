import { connect, createServer, type Socket } from 'node:net';

// A peer that hangs up while the other still connects or flushes lets it finish first.
const hangUp = (peer: Socket) =>
  peer.connecting || peer.writableLength > 0 ? peer.end() : peer.destroy();

// A unix socket the sandbox can mount, forwarding to one port on the host's own loopback.
// The sandbox has no network to dial the port itself.
export const forwardHostPort = ({ port, socket }: { port: number; socket: string }) =>
  new Promise<{ close: () => void }>((resolve, reject) => {
    const server = createServer((client) => {
      const upstream = connect(port, '127.0.0.1');
      client.pipe(upstream);
      upstream.pipe(client);
      client.on('error', () => upstream.destroy());
      upstream.on('error', () => client.destroy());
      client.on('close', () => hangUp(upstream));
      upstream.on('close', () => hangUp(client));
    });
    server.once('error', reject);
    server.listen(socket, () => resolve({ close: () => server.close() }));
  });
