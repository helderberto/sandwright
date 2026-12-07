import { routeRequest } from './route.ts';

describe('routeRequest for devices', () => {
  it.each([
    ['POST', '/api/pair', { kind: 'pair' }],
    ['POST', '/api/pairing', { kind: 'openPairing' }],
    ['GET', '/api/devices', { kind: 'devices' }],
    ['POST', '/api/devices/a1b2c3d4/revoke', { kind: 'revokeDevice', id: 'a1b2c3d4' }],
  ])('routes %s %s', (method, url, route) => {
    expect(routeRequest({ method, url })).toEqual(route);
  });

  it.each([
    ['POST', '/api/devices/..%2Fx/revoke'],
    ['POST', '/api/devices/A1B2C3D4/revoke'],
  ])('finds no device at %s %s', (method, url) => {
    expect(routeRequest({ method, url })).toEqual({ kind: 'notFound' });
  });

  it.each([
    ['GET', '/api/pair'],
    ['GET', '/api/pairing'],
    ['POST', '/api/devices'],
  ])('refuses %s %s', (method, url) => {
    expect(routeRequest({ method, url })).toEqual({ kind: 'methodNotAllowed' });
  });
});
