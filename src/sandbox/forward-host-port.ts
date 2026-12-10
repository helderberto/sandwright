import { connect, createServer } from 'node:net';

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
      client.on('close', () => upstream.destroy());
      upstream.on('close', () => client.destroy());
    });
    server.once('error', reject);
    server.listen(socket, () => resolve({ close: () => server.close() }));
  });
