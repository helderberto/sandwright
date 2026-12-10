import { connect, createServer } from 'node:net';
import { join } from 'node:path';
import { it } from './temp-dir.ts';
import { forwardHostPort } from './forward-host-port.ts';

const echoServer = () =>
  new Promise<{ port: number; close: () => void }>((resolve) => {
    const server = createServer((socket) => {
      socket.on('data', (chunk) => socket.write(`echo:${chunk.toString()}`));
    });
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        port: typeof address === 'object' && address !== null ? address.port : 0,
        close: () => server.close(),
      });
    });
  });

const receivingServer = () =>
  new Promise<{ port: number; received: () => string; close: () => void }>((resolve) => {
    const chunks: string[] = [];
    const server = createServer((socket) => {
      socket.on('data', (chunk) => chunks.push(chunk.toString()));
    });
    server.listen(0, '127.0.0.1', () => {
      const address = server.address();
      resolve({
        port: typeof address === 'object' && address !== null ? address.port : 0,
        received: () => chunks.join(''),
        close: () => server.close(),
      });
    });
  });

describe('forwardHostPort', () => {
  it('delivers what a client sent before it hung up', async ({ tempDir }) => {
    const origin = await receivingServer();
    const socket = join(tempDir, 'host.sock');
    const forward = await forwardHostPort({ port: origin.port, socket });
    try {
      connect(socket).end('payload');

      await vi.waitFor(() => expect(origin.received()).toBe('payload'));
    } finally {
      forward.close();
      origin.close();
    }
  });

  it('carries a connection on its unix socket to the host loopback port', async ({ tempDir }) => {
    const origin = await echoServer();
    const socket = join(tempDir, 'host.sock');
    const forward = await forwardHostPort({ port: origin.port, socket });
    try {
      const answer = await new Promise<string>((resolve) => {
        const client = connect(socket);
        client.on('data', (chunk) => resolve(chunk.toString()));
        client.write('hi');
      });

      expect(answer).toBe('echo:hi');
    } finally {
      forward.close();
      origin.close();
    }
  });

  it('drops the client when nothing listens on the port', async ({ tempDir }) => {
    const origin = await echoServer();
    origin.close();
    const socket = join(tempDir, 'host.sock');
    const forward = await forwardHostPort({ port: origin.port, socket });
    try {
      await new Promise<void>((resolve) => {
        const client = connect(socket);
        client.on('error', () => resolve());
        client.on('close', () => resolve());
      });
    } finally {
      forward.close();
    }
  });
});
