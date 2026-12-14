import { isAllowedHost, lineCount, routeRequest } from './route.ts';

const get = (url: string) => routeRequest({ method: 'GET', url });

describe('routeRequest', () => {
  it.each([
    ['/api/health', { kind: 'health' }],
    ['/api/health/ready', { kind: 'ready' }],
    ['/api/machine', { kind: 'machine' }],
    ['/api/follow-ups', { kind: 'followUps' }],
    ['/api/pulls', { kind: 'pulls' }],
    ['/api/projects', { kind: 'projects' }],
    ['/api/runs', { kind: 'runs' }],
    ['/api/runs?x=1', { kind: 'runs' }],
    ['/api/events', { kind: 'events' }],
    ['/api/runs/sandwright-fix-1/log', { kind: 'log', id: 'sandwright-fix-1', lines: 200 }],
    ['/api/runs/sandwright-fix-1/log?lines=50', { kind: 'log', id: 'sandwright-fix-1', lines: 50 }],
    ['/api/runs/sandwright-fix-1/work', { kind: 'work', id: 'sandwright-fix-1' }],
    [
      '/api/runs/sandwright-fix-1/evidence/light-360-home.png',
      { kind: 'evidence', id: 'sandwright-fix-1', name: 'light-360-home.png' },
    ],
    [
      '/api/runs/sandwright-fix-1/evidence/a%20b.png',
      { kind: 'evidence', id: 'sandwright-fix-1', name: 'a b.png' },
    ],
    ['/', { kind: 'static', pathname: '/' }],
    ['/assets/app.js', { kind: 'static', pathname: '/assets/app.js' }],
    ['/runs/abc', { kind: 'static', pathname: '/runs/abc' }],
  ])('routes %s', (url, route) => {
    expect(get(url)).toEqual(route);
  });

  it.each([
    '/api',
    '/api/unknown',
    '/api/runs/a/b/log',
    '/api/runs/..%2Fetc/log',
    '/api/runs/%2e%2e/log',
    '/api/runs/a%20b/log',
    '/api/runs/..%2Fetc/work',
    '/api/runs/sandwright-fix-1/diff',
    '/api/runs/sandwright-fix-1/evidence/',
    '/api/runs/sandwright-fix-1/evidence/a/b.png',
    '/api/runs/sandwright-fix-1/evidence/..%2Fa.png',
    '/api/runs/..%2Fa/evidence/a.png',
    '/api/runs/sandwright-fix-1/evidence/%2e%2e',
  ])('finds nothing at %s', (url) => {
    expect(get(url)).toEqual({ kind: 'notFound' });
  });

  it.each(['stop', 'retry', 'continue', 'discard'] as const)(
    'routes a POST to %s a run',
    (action) => {
      expect(routeRequest({ method: 'POST', url: `/api/runs/sandwright-fix-1/${action}` })).toEqual(
        {
          kind: 'action',
          action,
          id: 'sandwright-fix-1',
        },
      );
    },
  );

  it('routes a POST to stop a batch', () => {
    expect(routeRequest({ method: 'POST', url: '/api/batches/sandwright-1/stop' })).toEqual({
      kind: 'action',
      action: 'stopBatch',
      id: 'sandwright-1',
    });
  });

  it.each(['pause', 'resume'] as const)('routes a POST to %s a project', (action) => {
    expect(routeRequest({ method: 'POST', url: `/api/projects/0123456789ab/${action}` })).toEqual({
      kind: 'projectAction',
      action,
      id: '0123456789ab',
    });
  });

  it('answers 404 for a project id of another shape', () => {
    expect(routeRequest({ method: 'POST', url: '/api/projects/..%2Fetc/pause' })).toEqual({
      kind: 'notFound',
    });
  });

  it.each(['/api/batches/a%20b/stop', '/api/batches/..%2Fetc/stop'])(
    'finds no batch to stop at %s',
    (url) => {
      expect(routeRequest({ method: 'POST', url })).toEqual({ kind: 'notFound' });
    },
  );

  it.each(['/api/batches/b1/retry', '/api/runs/sandwright-fix-1/stopBatch'])(
    'refuses a POST to an unknown action at %s',
    (url) => {
      expect(routeRequest({ method: 'POST', url })).toEqual({ kind: 'methodNotAllowed' });
    },
  );

  it.each(['resolve', 'unresolve', 'approve', 'fail', 'ready', 'close'] as const)(
    'routes a POST to %s a run',
    (action) => {
      expect(routeRequest({ method: 'POST', url: `/api/runs/sandwright-fix-1/${action}` })).toEqual(
        {
          kind: 'action',
          action,
          id: 'sandwright-fix-1',
        },
      );
    },
  );

  it.each(['/api/runs/..%2Fetc/resolve', '/api/runs/a%20b/unresolve'])(
    'finds no run to act on at %s',
    (url) => {
      expect(routeRequest({ method: 'POST', url })).toEqual({ kind: 'notFound' });
    },
  );

  it('finds nothing on a GET to an action', () => {
    expect(get('/api/runs/sandwright-fix-1/resolve')).toEqual({ kind: 'notFound' });
  });

  it.each(['PUT', 'PATCH', 'DELETE'])('refuses %s on an action', (method) => {
    expect(routeRequest({ method, url: '/api/runs/sandwright-fix-1/resolve' })).toEqual({
      kind: 'methodNotAllowed',
    });
  });

  it.each(['POST', 'PUT', 'PATCH', 'DELETE'])('refuses %s, on every route', (method) => {
    ['/api/runs', '/api/runs/sandwright-fix-1/work', '/api/runs/sandwright-fix-1/log'].forEach(
      (url) => {
        expect(routeRequest({ method, url })).toEqual({ kind: 'methodNotAllowed' });
      },
    );
  });

  it.each([undefined, 'http://evil.example/api/runs', '/%E0%A4%A', '/a%00b'])(
    'refuses a malformed target: %s',
    (url) => {
      expect(routeRequest({ method: 'GET', url })).toEqual({ kind: 'badRequest' });
    },
  );

  it('keeps dot segments out of static paths', () => {
    expect(get('/../../etc/passwd')).toEqual({ kind: 'static', pathname: '/etc/passwd' });
  });
});

describe('isAllowedHost', () => {
  it.each(['localhost:4477', '127.0.0.1:4477'])('allows %s', (host) => {
    expect(isAllowedHost({ host, port: 4477 })).toBe(true);
  });

  it.each([undefined, 'localhost', 'localhost:80', 'evil.example:4477', '127.0.0.1.nip.io:4477'])(
    'refuses %s',
    (host) => {
      expect(isAllowedHost({ host, port: 4477 })).toBe(false);
    },
  );
});

describe('isAllowedHost with LAN names', () => {
  const hostnames = ['localhost', '127.0.0.1', 'my-mac.local', '192.168.1.20'];

  it.each(['my-mac.local:4477', 'My-Mac.local:4477', '192.168.1.20:4477', 'localhost:4477'])(
    'allows %s',
    (host) => {
      expect(isAllowedHost({ host, port: 4477, hostnames })).toBe(true);
    },
  );

  it.each(['evil.example:4477', '192.168.1.21:4477', 'my-mac.local:80'])('refuses %s', (host) => {
    expect(isAllowedHost({ host, port: 4477, hostnames })).toBe(false);
  });
});

describe('lineCount', () => {
  it.each([
    [null, 200],
    ['50', 50],
    ['0', 200],
    ['-3', 200],
    ['1.5', 200],
    ['many', 200],
    ['999999', 2000],
  ])('reads %s as %i', (value, count) => {
    expect(lineCount(value)).toBe(count);
  });
});
