import type { RemoteConfig } from '#/shared';
import { cloudflareIdentity } from './cloudflare-identity.ts';
import { tailscaleIdentity } from './tailscale-identity.ts';
import { CLOUDFLARE_HEADER } from './constants.ts';
import type { Access, IdentityCheck, IdentityRequest } from './types.ts';

export const identityCheckFor = (remote: RemoteConfig): IdentityCheck =>
  remote.provider === 'cloudflare-access' ? cloudflareIdentity({ remote }) : tailscaleIdentity;

// Deny by default: no verified identity is 401, a verified one off the list is 403.
export const authenticate = async ({
  remote,
  check,
  request,
}: {
  remote: Pick<RemoteConfig, 'allow'>;
  check: IdentityCheck;
  request: IdentityRequest;
}): Promise<Access> => {
  const login = await check(request).catch(() => null);
  if (login === null) {
    const reason = request.headers[CLOUDFLARE_HEADER] === undefined ? 'no identity' : 'bad token';
    return { kind: 'refused', status: 401, reason };
  }
  return remote.allow.includes(login)
    ? { kind: 'allowed', login }
    : { kind: 'refused', status: 403, reason: 'identity off the list', login };
};
