import { pushRoute } from './push-route.ts';
import { routeRequest } from './route.ts';

describe('pushRoute', () => {
  it.each([
    ['GET', '/api/push/key', 'pushKey'],
    ['POST', '/api/push/subscribe', 'pushSubscribe'],
    ['POST', '/api/push/unsubscribe', 'pushUnsubscribe'],
  ])('routes %s %s', (method, pathname, kind) => {
    expect(pushRoute({ method, pathname })).toEqual({ kind });
    expect(routeRequest({ method, url: pathname })).toEqual({ kind });
  });

  it('refuses the wrong method, and ignores other paths', () => {
    expect(pushRoute({ method: 'GET', pathname: '/api/push/subscribe' })).toEqual({
      kind: 'methodNotAllowed',
    });
    expect(pushRoute({ method: 'POST', pathname: '/api/push/key' })).toEqual({
      kind: 'methodNotAllowed',
    });
    expect(pushRoute({ method: 'GET', pathname: '/api/runs' })).toBeNull();
  });
});
