import { isLocal, remoteRule } from './remote-access.ts';

describe('isLocal', () => {
  it.each(['127.0.0.1', '::1', '::ffff:127.0.0.1'])(
    'counts a request from %s to localhost as this machine',
    (remoteAddress) => {
      expect(isLocal({ remoteAddress, host: 'localhost:4477', port: 4477 })).toBe(true);
      expect(isLocal({ remoteAddress, host: '127.0.0.1:4477', port: 4477 })).toBe(true);
    },
  );

  it('counts a request from another address as another device', () => {
    expect(isLocal({ remoteAddress: '192.168.1.30', host: 'localhost:4477', port: 4477 })).toBe(
      false,
    );
    expect(isLocal({ remoteAddress: undefined, host: 'localhost:4477', port: 4477 })).toBe(false);
  });

  it('counts a loopback request by the LAN name as another device', () => {
    expect(isLocal({ remoteAddress: '127.0.0.1', host: 'my-mac.local:4477', port: 4477 })).toBe(
      false,
    );
  });
});

describe('remoteRule', () => {
  it.each([
    ['pair', 'open'],
    ['static', 'open'],
    ['notFound', 'open'],
    ['badRequest', 'open'],
    ['methodNotAllowed', 'open'],
    ['runs', 'session'],
    ['pushKey', 'session'],
    ['pushSubscribe', 'session'],
    ['pushUnsubscribe', 'session'],
    ['events', 'session'],
    ['log', 'session'],
    ['evidence', 'session'],
    ['health', 'session'],
    ['ready', 'open'],
    ['action', 'session'],
    ['projectAction', 'forbidden'],
    ['openPairing', 'forbidden'],
    ['devices', 'forbidden'],
    ['revokeDevice', 'forbidden'],
  ] as const)('a paired device reaching %s is %s', (kind, rule) => {
    expect(remoteRule(kind)).toBe(rule);
  });
});
