import { createServer, type Server } from 'node:net';
import { setTimeout as sleep } from 'node:timers/promises';

const REACH_WINDOW_MS = 300;

export interface Listener {
  readonly port: number;
  // Resolves true when something connected to the listener, false after a short quiet window.
  readonly wasReached: () => Promise<boolean>;
  readonly close: () => Promise<void>;
}

const listening = (server: Server, listen: (done: () => void) => void) =>
  new Promise<Listener>((resolve) => {
    const reached = new Promise<boolean>((done) => {
      server.once('connection', (socket) => {
        socket.destroy();
        done(true);
      });
    });
    listen(() => {
      const address = server.address();
      resolve({
        port: typeof address === 'object' && address !== null ? address.port : 0,
        wasReached: () => Promise.race([reached, sleep(REACH_WINDOW_MS, false)]),
        close: () => new Promise((closed) => server.close(() => closed())),
      });
    });
  });

export const listenOnTcp = (host: string) => {
  const server = createServer();
  return listening(server, (done) => server.listen(0, host, done));
};

export const listenOnSocket = (path: string) => {
  const server = createServer();
  return listening(server, (done) => server.listen(path, done));
};
