import { LOOPBACK_ADDRESSES, TAILSCALE_HEADER } from './constants.ts';
import type { IdentityCheck } from './types.ts';

// tailscaled strips a client's own copy of the header, but only a peer on loopback is tailscaled.
// Anything else could have written the header itself.
export const tailscaleIdentity: IdentityCheck = async ({ headers, remoteAddress }) => {
  if (!LOOPBACK_ADDRESSES.some((address) => address === remoteAddress)) {
    return null;
  }
  const value = headers[TAILSCALE_HEADER];
  return typeof value === 'string' && value.trim() !== '' ? value.trim().toLowerCase() : null;
};
