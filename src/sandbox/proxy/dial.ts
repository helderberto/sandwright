import { lookup } from 'node:dns/promises';
import { connect, isIP, type Socket } from 'node:net';
import { isForbiddenAddress } from './forbidden-address.ts';
import type { Target } from './parse-target.ts';

const CONNECT_TIMEOUT_MS = 10_000;

export class ForbiddenAddressError extends Error {}

export type Refuse = (address: string) => boolean;

// Connects to the address the name resolved to, never the name again, so a second lookup can't differ.
// A name that resolves to a private or loopback address is refused: DNS rebinding to the host.
export const dial = async ({
  target,
  refuse = isForbiddenAddress,
}: {
  target: Target;
  refuse?: Refuse;
}): Promise<Socket> => {
  const addresses =
    isIP(target.host) === 0
      ? (await lookup(target.host, { all: true, verbatim: true })).map(({ address }) => address)
      : [target.host];
  const [first] = addresses;
  if (first === undefined || addresses.some(refuse)) {
    throw new ForbiddenAddressError(
      `${target.host} resolves to an address the sandbox may not reach`,
    );
  }
  return new Promise<Socket>((resolve, reject) => {
    const socket = connect({ host: first, port: target.port, timeout: CONNECT_TIMEOUT_MS });
    socket.once('connect', () => {
      socket.setTimeout(0);
      resolve(socket);
    });
    socket.once('timeout', () => socket.destroy(new Error('connect timed out')));
    socket.once('error', reject);
  });
};
