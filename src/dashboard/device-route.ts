export type DeviceRoute =
  | { readonly kind: 'pair' }
  | { readonly kind: 'openPairing' }
  | { readonly kind: 'devices' }
  | { readonly kind: 'revokeDevice'; readonly id: string };

const REVOKE_ROUTE = /^\/api\/devices\/([^/]+)\/revoke$/;

const DEVICE_ID = /^[0-9a-f]{8}$/;

const ROUTES: Readonly<Record<string, { readonly method: string; readonly route: DeviceRoute }>> = {
  '/api/pair': { method: 'POST', route: { kind: 'pair' } },
  '/api/pairing': { method: 'POST', route: { kind: 'openPairing' } },
  '/api/devices': { method: 'GET', route: { kind: 'devices' } },
};

// A device route, a refusal, or null for a path that isn't one.
export const deviceRoute = ({
  method,
  pathname,
}: {
  method: string | undefined;
  pathname: string;
}): DeviceRoute | { readonly kind: 'methodNotAllowed' | 'notFound' } | null => {
  const fixed = ROUTES[pathname];
  if (fixed !== undefined) {
    return fixed.method === method ? fixed.route : { kind: 'methodNotAllowed' };
  }
  const [, id] = REVOKE_ROUTE.exec(pathname) ?? [];
  if (id === undefined) {
    return null;
  }
  if (method !== 'POST') {
    return { kind: 'methodNotAllowed' };
  }
  return DEVICE_ID.test(id) ? { kind: 'revokeDevice', id } : { kind: 'notFound' };
};
