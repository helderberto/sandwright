import type { Socket } from 'node:net';

const REASONS: Readonly<Record<number, string>> = {
  400: 'Bad Request',
  403: 'Forbidden',
  502: 'Bad Gateway',
};

// A raw reply on a socket, for a CONNECT that never became a tunnel. The client fails at once.
export const refuseSocket = ({
  socket,
  status,
  message,
}: {
  socket: Socket;
  status: number;
  message: string;
}) => {
  const body = `sandwright: ${message}\n`;
  socket.end(
    `HTTP/1.1 ${status} ${REASONS[status] ?? 'Error'}\r\nContent-Type: text/plain\r\nContent-Length: ${Buffer.byteLength(body)}\r\nConnection: close\r\n\r\n${body}`,
  );
};

export const blockedMessage = (host: string) =>
  `${host} is not on the network allowlist. Add "${host}" to network.allow to allow it.`;
