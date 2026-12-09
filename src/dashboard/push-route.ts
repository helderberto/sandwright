export type PushRoute =
  | { readonly kind: 'pushKey' }
  | { readonly kind: 'pushSubscribe' }
  | { readonly kind: 'pushUnsubscribe' };

const ROUTES: Readonly<Record<string, { readonly method: string; readonly route: PushRoute }>> = {
  '/api/push/key': { method: 'GET', route: { kind: 'pushKey' } },
  '/api/push/subscribe': { method: 'POST', route: { kind: 'pushSubscribe' } },
  '/api/push/unsubscribe': { method: 'POST', route: { kind: 'pushUnsubscribe' } },
};

// A push route, a refusal, or null for a path that isn't one.
export const pushRoute = ({
  method,
  pathname,
}: {
  method: string | undefined;
  pathname: string;
}): PushRoute | { readonly kind: 'methodNotAllowed' } | null => {
  const fixed = ROUTES[pathname];
  if (fixed === undefined) {
    return null;
  }
  return fixed.method === method ? fixed.route : { kind: 'methodNotAllowed' };
};
